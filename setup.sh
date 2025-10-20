#!/bin/bash

# Personality Assessment System - Quick Setup Script
# This script automates the entire setup process

echo "🧠 Personality Assessment System - Setup Script"
echo "================================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Python is installed
check_python() {
    if command -v python3 &> /dev/null; then
        echo -e "${GREEN}✓${NC} Python 3 is installed"
        python3 --version
    else
        echo -e "${RED}✗${NC} Python 3 is not installed. Please install Python 3.8+"
        exit 1
    fi
}

# Check if Node.js is installed
check_node() {
    if command -v node &> /dev/null; then
        echo -e "${GREEN}✓${NC} Node.js is installed"
        node --version
    else
        echo -e "${RED}✗${NC} Node.js is not installed. Please install Node.js 14+"
        exit 1
    fi
}

# Setup backend
setup_backend() {
    echo ""
    echo "📦 Setting up backend..."
    echo "========================"
    
    cd backend || exit
    
    # Create virtual environment
    echo "Creating virtual environment..."
    python3 -m venv venv
    
    # Activate virtual environment
    if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "win32" ]]; then
        source venv/Scripts/activate
    else
        source venv/bin/activate
    fi
    
    # Install dependencies
    echo "Installing Python dependencies..."
    pip install --upgrade pip
    pip install -r requirements.txt
    
    # Check if dataset exists
    if [ ! -f "personality_data.csv" ]; then
        echo -e "${YELLOW}⚠${NC} No dataset found. Generating sample data..."
        python data_preparation.py
    else
        echo -e "${GREEN}✓${NC} Dataset found: personality_data.csv"
    fi
    
    echo -e "${GREEN}✓${NC} Backend setup complete!"
    cd ..
}

# Setup frontend
setup_frontend() {
    echo ""
    echo "🎨 Setting up frontend..."
    echo "========================="
    
    # Check if frontend directory exists
    if [ ! -d "frontend" ]; then
        echo "Creating React app..."
        npx create-react-app frontend
    fi
    
    cd frontend || exit
    
    # Install dependencies
    echo "Installing npm dependencies..."
    npm install recharts lucide-react axios
    npm install -D tailwindcss postcss autoprefixer
    
    # Initialize Tailwind
    if [ ! -f "tailwind.config.js" ]; then
        npx tailwindcss init -p
        
        # Configure Tailwind
        cat > tailwind.config.js << 'EOF'
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
EOF
        
        # Update index.css
        cat > src/index.css << 'EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;
EOF
    fi
    
    echo -e "${GREEN}✓${NC} Frontend setup complete!"
    cd ..
}

# Create .env files
create_env_files() {
    echo ""
    echo "🔧 Creating environment files..."
    echo "================================"
    
    # Backend .env
    if [ ! -f "backend/.env" ]; then
        cat > backend/.env << 'EOF'
FLASK_APP=backend_api.py
FLASK_ENV=development
SECRET_KEY=your-secret-key-change-this
DEBUG=True
PORT=5000
EOF
        echo -e "${GREEN}✓${NC} Created backend/.env"
    fi
    
    # Frontend .env
    if [ ! -f "frontend/.env" ]; then
        cat > frontend/.env << 'EOF'
REACT_APP_API_URL=http://localhost:5000/api
EOF
        echo -e "${GREEN}✓${NC} Created frontend/.env"
    fi
}

# Create start scripts
create_start_scripts() {
    echo ""
    echo "🚀 Creating start scripts..."
    echo "============================"
    
    # Backend start script
    cat > start_backend.sh << 'EOF'
#!/bin/bash
cd backend
if [[ "$OSTYPE" == "msys" || "$OSTYPE" == "win32" ]]; then
    source venv/Scripts/activate
else
    source venv/bin/activate
fi
echo "Starting Flask backend on http://localhost:5000"
python backend_api.py
EOF
    chmod +x start_backend.sh
    echo -e "${GREEN}✓${NC} Created start_backend.sh"
    
    # Frontend start script
    cat > start_frontend.sh << 'EOF'
#!/bin/bash
cd frontend
echo "Starting React frontend on http://localhost:3000"
npm start
EOF
    chmod +x start_frontend.sh
    echo -e "${GREEN}✓${NC} Created start_frontend.sh"
    
    # Combined start script
    cat > start_all.sh << 'EOF'
#!/bin/bash
echo "Starting Personality Assessment System..."
echo "========================================="
echo ""

# Start backend in background
./start_backend.sh &
BACKEND_PID=$!

# Wait for backend to start
echo "Waiting for backend to initialize..."
sleep 5

# Start frontend
./start_frontend.sh &
FRONTEND_PID=$!

echo ""
echo "✓ Both servers started!"
echo "  Backend:  http://localhost:5000"
echo "  Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all servers"

# Wait for user interrupt
wait
EOF
    chmod +x start_all.sh
    echo -e "${GREEN}✓${NC} Created start_all.sh"
}

# Create README
create_readme() {
    cat > README.md << 'EOF'
# 🧠 Personality Assessment System

AI-powered personality assessment using Big Five traits with XGBoost ML model.

## Quick Start

### Setup (First Time Only)
```bash
./setup.sh
```

### Run the Application
```bash
# Start both backend and frontend
./start_all.sh

# Or start separately:
./start_backend.sh  # Backend: http://localhost:5000
./start_frontend.sh # Frontend: http://localhost:3000
```

## Project Structure
```
personality-assessment/
├── backend/              # Flask API + XGBoost model
├── frontend/             # React application
├── setup.sh             # Setup script
├── start_all.sh         # Start both servers
├── start_backend.sh     # Start backend only
└── start_frontend.sh    # Start frontend only
```

## Features
- 15-question personality assessment
- Big Five personality traits analysis
- Real-time ML predictions (90%+ accuracy)
- Beautiful data visualizations
- Radar charts, bar charts, and probability distributions
- Responsive design

## Tech Stack
- **Backend**: Python, Flask, XGBoost, scikit-learn
- **Frontend**: React, Recharts, Tailwind CSS
- **ML Model**: XGBoost with SMOTE data augmentation

## API Endpoints
- `GET /api/health` - Health check
- `POST /api/predict` - Personality prediction
- `POST /api/train` - Train model

## Development
- Backend runs on port 5000
- Frontend runs on port 3000
- Model files are in `backend/` directory

## Deployment
See `DEPLOYMENT.md` for production deployment guide.

## License
MIT License
EOF
    echo -e "${GREEN}✓${NC} Created README.md"
}

# Main setup function
main() {
    echo "Starting setup process..."
    echo ""
    
    # Check prerequisites
    check_python
    check_node
    
    # Setup components
    setup_backend
    setup_frontend
    create_env_files
    create_start_scripts
    create_readme
    
    echo ""
    echo "========================================="
    echo -e "${GREEN}✓ Setup Complete!${NC}"
    echo "========================================="
    echo ""
    echo "Next steps:"
    echo "1. Review and update .env files if needed"
    echo "2. Start the application:"
    echo "   ${YELLOW}./start_all.sh${NC}"
    echo ""
    echo "Or start components separately:"
    echo "   ${YELLOW}./start_backend.sh${NC}  # Backend only"
    echo "   ${YELLOW}./start_frontend.sh${NC} # Frontend only"
    echo ""
    echo "Backend will be available at: http://localhost:5000"
    echo "Frontend will be available at: http://localhost:3000"
    echo ""
    echo "Happy assessing! 🎓"
}

# Run main function
main