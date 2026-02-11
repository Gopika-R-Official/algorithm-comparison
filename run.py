#!/usr/bin/env python3
"""
Run script for EV RouteX
"""

import os
import sys

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app

if __name__ == '__main__':
    print("🚀 Starting EV RouteX Server...")
    print("🌐 Open: http://localhost:5000")
    app.run(debug=True, port=5000, host='0.0.0.0')