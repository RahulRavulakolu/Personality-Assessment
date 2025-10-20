"""
Personality Dataset Preparation Tool
This script helps create or prepare a training dataset for personality assessment
"""

import pandas as pd
import numpy as np


# -----------------------------
# Dataset Preparation Function
# -----------------------------
def prepare_personality_dataset(input_csv='your_raw_data.csv', output_csv='personality_data.csv'):
    """
    Prepare and clean personality dataset for training.
    Expected input columns:
        - Student_ID, Name, Gender, Age
        - Openness_1, Openness_2, Openness_3
        - Conscientiousness_1, Conscientiousness_2, Conscientiousness_3
        - Extraversion_1, Extraversion_2, Extraversion_3
        - Agreeableness_1, Agreeableness_2, Agreeableness_3
        - Neuroticism_1, Neuroticism_2, Neuroticism_3
        - Personality (target)
    """
    # Load raw data
    df = pd.read_csv(input_csv)
    print(f"Original dataset shape: {df.shape}\nColumns: {df.columns.tolist()}")

    # Drop missing values
    df = df.dropna()

    # Define trait question columns
    traits = {
        'Openness': [f'Openness_{i}' for i in range(1, 4)],
        'Conscientiousness': [f'Conscientiousness_{i}' for i in range(1, 4)],
        'Extraversion': [f'Extraversion_{i}' for i in range(1, 4)],
        'Agreeableness': [f'Agreeableness_{i}' for i in range(1, 4)],
        'Neuroticism': [f'Neuroticism_{i}' for i in range(1, 4)],
    }

    # Calculate mean scores for each trait
    for trait, cols in traits.items():
        missing_cols = [c for c in cols if c not in df.columns]
        if missing_cols:
            print(f"Warning: Missing columns for {trait}: {missing_cols}")
            continue
        df[f'{trait}_Score'] = df[cols].mean(axis=1)

    # Define features
    feature_columns = ['Gender', 'Age'] + [f'{t}_Score' for t in traits.keys() if f'{t}_Score' in df.columns]

    # Create target column if missing
    if 'Personality' not in df.columns:
        print("Personality column missing, creating based on dominant trait...")
        score_cols = [f'{t}_Score' for t in traits.keys() if f'{t}_Score' in df.columns]
        df['Personality'] = df[score_cols].idxmax(axis=1).str.replace('_Score', '')

    feature_columns.append('Personality')

    # Final dataset
    df_final = df[feature_columns].copy()
    df_final.to_csv(output_csv, index=False)

    print(f"\nProcessed dataset saved to: {output_csv}")
    print(f"Final shape: {df_final.shape}")
    print("\nPersonality distribution:")
    print(df_final['Personality'].value_counts())
    return df_final


# -----------------------------
# Synthetic Dataset Generator
# -----------------------------
def create_sample_dataset(n_samples=5000, output_csv='personality_data.csv'):
    """
    Generate synthetic dataset for testing or training purposes
    """
    np.random.seed(42)
    data = {
        'Gender': np.random.choice(['Male', 'Female'], n_samples),
        'Age': np.random.randint(18, 26, n_samples)
    }

    traits = ['Openness', 'Conscientiousness', 'Extraversion', 'Agreeableness', 'Neuroticism']

    # Generate scores with dominant trait
    dominant_traits = np.random.choice(traits, size=n_samples)
    for trait in traits:
        data[f'{trait}_Score'] = [
            round(np.random.uniform(3.5, 5.0), 2) if dom == trait else round(np.random.uniform(2.0, 4.0), 2)
            for dom in dominant_traits
        ]
    data['Personality'] = dominant_traits

    df = pd.DataFrame(data)

    # Add simple correlations
    df.loc[df['Conscientiousness_Score'] > 4.0, 'Neuroticism_Score'] *= 0.7
    df.loc[df['Extraversion_Score'] > 4.0, 'Neuroticism_Score'] *= 0.8

    df.to_csv(output_csv, index=False)
    print(f"Synthetic dataset created: {output_csv}\nShape: {df.shape}")
    print("\nPersonality distribution:")
    print(df['Personality'].value_counts())
    return df


# -----------------------------
# Main
# -----------------------------
if __name__ == '__main__':
    print("Personality Dataset Preparation Tool")
    print("="*60)

    # Option 1: Prepare your own CSV
    # prepare_personality_dataset('your_data.csv', 'personality_data.csv')

    # Option 2: Generate synthetic dataset
    create_sample_dataset(n_samples=5000, output_csv='personality_data.csv')

    print("\n✓ Dataset preparation complete!")
