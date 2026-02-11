#!/bin/bash

echo "Setting up EV RouteX..."

# Create virtual environment
cd backend
python -m venv .venv

# Activate virtual environment (Linux/Mac)
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Test the setup
python test_algorithms.py

echo ""
echo "Setup complete!"
echo "To run the application:"
echo "cd backend"
echo "python app.py"
echo ""
echo "Then open: http://localhost:5000"