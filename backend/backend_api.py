from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import joblib
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import accuracy_score, classification_report
from xgboost import XGBClassifier
from imblearn.over_sampling import SMOTE
import os

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# Global variables for model, scaler, and encoder
model = None
scaler = None
label_encoder = None
feature_columns = None

def train_model():
    """Train the XGBoost model with the personality dataset"""
    global model, scaler, label_encoder, feature_columns
    
    print("Loading dataset...")
    df = pd.read_csv('personality_data.csv')
    print(f"Dataset loaded: {df.shape}")
    print("\nClass distribution:")
    print(df['Personality'].value_counts())
    
    # Encode target labels
    label_encoder = LabelEncoder()
    df['Personality_encoded'] = label_encoder.fit_transform(df['Personality'])
    print("\nEncoded classes:", list(label_encoder.classes_))
    
    # Split features and target
    X = df.drop(['Personality', 'Personality_encoded'], axis=1)
    y = df['Personality_encoded']
    
    # One-hot encode categorical features
    X_encoded = pd.get_dummies(X, drop_first=True)
    feature_columns = X_encoded.columns.tolist()
    print(f"\nFeatures after encoding: {len(feature_columns)} columns")
    
    # Scale features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X_encoded)
    
    # Apply SMOTE for data augmentation
    print("\nApplying SMOTE for data augmentation...")
    smote = SMOTE(random_state=42)
    X_aug, y_aug = smote.fit_resample(X_scaled, y)
    print(f"Original dataset shape: {X.shape}")
    print(f"Augmented dataset shape: {X_aug.shape}")
    
    # Save augmented dataset
    augmented_df = pd.DataFrame(X_aug, columns=feature_columns)
    augmented_df['Personality_encoded'] = y_aug
    augmented_df['Personality'] = label_encoder.inverse_transform(y_aug)
    augmented_df.to_csv('augmented_personality_data.csv', index=False)
    print("Augmented dataset saved!")
    
    # Initialize XGBoost classifier
    model = XGBClassifier(
        n_estimators=300,
        learning_rate=0.05,
        max_depth=5,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=42,
        use_label_encoder=False,
        eval_metric='mlogloss'
    )
    
    # Cross-validation
    print("\nPerforming 5-Fold Cross-Validation...")
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(model, X_aug, y_aug, cv=cv, scoring='accuracy')
    print(f"Cross-validated accuracy scores: {cv_scores}")
    print(f"Mean CV accuracy: {cv_scores.mean():.4f} (+/- {cv_scores.std():.4f})")
    
    # Train-test split
    X_train, X_test, y_train, y_test = train_test_split(
        X_aug, y_aug, test_size=0.2, random_state=42, stratify=y_aug
    )
    
    # Train model
    print("\nTraining final model...")
    model.fit(X_train, y_train)
    
    # Evaluate
    y_pred = model.predict(X_test)
    test_accuracy = accuracy_score(y_test, y_pred)
    print(f"\nTest Accuracy: {test_accuracy:.4f}")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=label_encoder.classes_))
    
    # Save model, scaler, and encoder
    joblib.dump(model, 'personality_model.pkl')
    joblib.dump(scaler, 'scaler.pkl')
    joblib.dump(label_encoder, 'label_encoder.pkl')
    joblib.dump(feature_columns, 'feature_columns.pkl')
    print("\nModel, scaler, and encoders saved successfully!")
    
    return test_accuracy

def load_model():
    """Load pre-trained model, scaler, and encoder"""
    global model, scaler, label_encoder, feature_columns
    
    try:
        model = joblib.load('personality_model.pkl')
        scaler = joblib.load('scaler.pkl')
        label_encoder = joblib.load('label_encoder.pkl')
        feature_columns = joblib.load('feature_columns.pkl')
        print("Model loaded successfully!")
        return True
    except FileNotFoundError:
        print("Model files not found. Training new model...")
        return False

def preprocess_input(data):
    """Preprocess user input to match training data format"""
    # Create DataFrame from input
    input_df = pd.DataFrame([data])
    
    # One-hot encode if needed
    input_encoded = pd.get_dummies(input_df, drop_first=True)
    
    # Ensure all feature columns are present
    for col in feature_columns:
        if col not in input_encoded.columns:
            input_encoded[col] = 0
    
    # Reorder columns to match training data
    input_encoded = input_encoded[feature_columns]
    
    # Scale features
    input_scaled = scaler.transform(input_encoded)
    
    return input_scaled

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None
    })

@app.route('/api/predict', methods=['POST'])
def predict_personality():
    """Predict personality type from user responses"""
    try:
        data = request.json
        
        # Extract user information
        name = data.get('name')
        gender = data.get('gender')
        answers = data.get('answers')  # List of 15 answers (1-5)
        
        if not all([name, gender, answers]) or len(answers) != 15:
            return jsonify({'error': 'Invalid input data'}), 400
        
        # Prepare input features
        # This should match your training data structure
        input_features = {
            'Gender': gender,
            'Age': 20,  # Default age, adjust as needed
            # Add answer features based on your dataset structure
            # Example: map answers to feature names from your CSV
        }
        
        # For demonstration, let's map answers to Big Five traits
        # You'll need to adjust this based on your actual dataset columns
        traits = ['Openness', 'Conscientiousness', 'Extraversion', 'Agreeableness', 'Neuroticism']
        for i, trait in enumerate(traits):
            # Each trait has 3 questions (indices i*3 to i*3+2)
            trait_scores = answers[i*3:(i*3)+3]
            input_features[f'{trait}_Score'] = sum(trait_scores) / len(trait_scores)
        
        # Preprocess input
        input_scaled = preprocess_input(input_features)
        
        # Make prediction
        prediction = model.predict(input_scaled)[0]
        probabilities = model.predict_proba(input_scaled)[0]
        
        # Get personality type
        personality_type = label_encoder.inverse_transform([prediction])[0]
        
        # Create probability distribution
        prob_distribution = []
        for idx, prob in enumerate(probabilities):
            prob_distribution.append({
                'type': label_encoder.inverse_transform([idx])[0],
                'probability': round(float(prob) * 100, 2)
            })
        
        # Sort by probability
        prob_distribution.sort(key=lambda x: x['probability'], reverse=True)
        
        # Calculate Big Five scores
        big_five_scores = {
            'openness': round(input_features.get('Openness_Score', 3.0), 2),
            'conscientiousness': round(input_features.get('Conscientiousness_Score', 3.0), 2),
            'extraversion': round(input_features.get('Extraversion_Score', 3.0), 2),
            'agreeableness': round(input_features.get('Agreeableness_Score', 3.0), 2),
            'emotional_stability': round(5 - input_features.get('Neuroticism_Score', 3.0), 2)
        }
        
        return jsonify({
            'success': True,
            'name': name,
            'gender': gender,
            'personality_type': personality_type,
            'confidence': round(float(max(probabilities)) * 100, 2),
            'probabilities': prob_distribution,
            'big_five_scores': big_five_scores
        })
        
    except Exception as e:
        print(f"Error in prediction: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/train', methods=['POST'])
def trigger_training():
    """Endpoint to trigger model training"""
    try:
        accuracy = train_model()
        return jsonify({
            'success': True,
            'message': 'Model trained successfully',
            'accuracy': float(accuracy)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Load or train model on startup
    if not load_model():
        if os.path.exists('personality_data.csv'):
            print("Training model with existing dataset...")
            train_model()
        else:
            print("WARNING: No model or dataset found!")
            print("Please provide 'personality_data.csv' or call /api/train endpoint")
    
    # Run Flask app
    app.run(debug=True, host='0.0.0.0', port=5000)