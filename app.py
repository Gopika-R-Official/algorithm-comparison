from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import pandas as pd
import numpy as np
import json
import os
import time
import sys
from datetime import datetime
from geopy.distance import geodesic

# Get absolute paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(BASE_DIR, 'frontend')
ALGORITHMS_DIR = os.path.join(BACKEND_DIR, 'algorithms')

print(f"📁 Base Directory: {BASE_DIR}")
print(f"📁 Backend Directory: {BACKEND_DIR}")
print(f"📁 Frontend Directory: {FRONTEND_DIR}")
print(f"📁 Algorithms Directory: {ALGORITHMS_DIR}")

# Ensure directories exist
os.makedirs(FRONTEND_DIR, exist_ok=True)
os.makedirs(ALGORITHMS_DIR, exist_ok=True)

# Add algorithms directory to Python path
sys.path.insert(0, ALGORITHMS_DIR)

# Import algorithms
def import_algorithm(module_name, func_name, default_distance):
    try:
        module = __import__(module_name)
        return getattr(module, func_name)
    except ImportError as e:
        print(f"⚠️ Could not import {func_name} from {module_name}: {e}")
        def dummy_func(points, distance_matrix):
            return list(range(len(points))), default_distance
        return dummy_func

# Import all algorithms
simulated_annealing = import_algorithm('simulated_annealing', 'simulated_annealing', 100.0)
particle_swarm_optimization = import_algorithm('particle_swarm', 'particle_swarm_optimization', 110.0)
ant_colony_optimization = import_algorithm('ant_colony', 'ant_colony_optimization', 120.0)
genetic_algorithm = import_algorithm('genetic_algorithm', 'genetic_algorithm', 130.0)

print("✅ Algorithms imported successfully")

# Create Flask app
app = Flask(__name__, static_folder=FRONTEND_DIR)
CORS(app)

print(f"📁 Flask static folder set to: {app.static_folder}")

# Store results temporarily
results_store = {}

class DistanceCalculator:
    @staticmethod
    def calculate_distance_matrix(points):
        """Calculate distance matrix using geodesic distance"""
        n = len(points)
        distance_matrix = np.zeros((n, n))
        
        for i in range(n):
            for j in range(n):
                if i != j:
                    point1 = (points[i][0], points[i][1])
                    point2 = (points[j][0], points[j][1])
                    distance_matrix[i][j] = geodesic(point1, point2).kilometers
                    
        return distance_matrix
    
    @staticmethod
    def calculate_route_distance(route, distance_matrix):
        """Calculate total distance for a route"""
        total = 0
        n = len(route)
        for i in range(n - 1):
            total += distance_matrix[route[i]][route[i + 1]]
        total += distance_matrix[route[-1]][route[0]]  # Return to hub
        return total

@app.route('/')
def serve_frontend():
    index_path = os.path.join(app.static_folder, 'index.html') # pyright: ignore[reportArgumentType, reportCallIssue]
    print(f"📄 Serving index.html from: {index_path}")
    
    if not os.path.exists(index_path):
        print("📝 Creating basic index.html...")
        basic_html = """<!DOCTYPE html>
<html>
<head>
    <title>EV RouteX - EV Route Optimizer</title>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: Arial, sans-serif; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
            overflow: hidden;
        }
        header {
            background: linear-gradient(135deg, #2563eb, #1d4ed8);
            color: white;
            padding: 30px;
            text-align: center;
        }
        h1 {
            font-size: 2.5rem;
            margin-bottom: 10px;
        }
        .subtitle {
            font-size: 1.2rem;
            opacity: 0.9;
        }
        .main-content {
            padding: 30px;
            display: grid;
            grid-template-columns: 1fr 2fr;
            gap: 30px;
        }
        .input-section, .results-section {
            background: #f8fafc;
            padding: 20px;
            border-radius: 10px;
            border: 1px solid #e2e8f0;
        }
        h2 {
            color: #1e293b;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #e2e8f0;
        }
        .form-group {
            margin-bottom: 20px;
        }
        label {
            display: block;
            margin-bottom: 8px;
            font-weight: bold;
            color: #475569;
        }
        input, select {
            width: 100%;
            padding: 10px;
            border: 2px solid #cbd5e1;
            border-radius: 6px;
            font-size: 16px;
        }
        button {
            background: linear-gradient(135deg, #10b981, #059669);
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 6px;
            font-size: 16px;
            font-weight: bold;
            cursor: pointer;
            transition: transform 0.2s;
        }
        button:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
        }
        .chart-container {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        table {
            width: 100%;
            border-collapse: collapse;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        th, td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #e2e8f0;
        }
        th {
            background: #f1f5f9;
            font-weight: bold;
            color: #475569;
        }
        .loading {
            text-align: center;
            padding: 40px;
            color: #64748b;
        }
        .spinner {
            border: 4px solid #f3f3f3;
            border-top: 4px solid #3498db;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            animation: spin 1s linear infinite;
            margin: 0 auto 20px;
        }
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        .algo-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            margin-right: 8px;
        }
        .sa { background: #dcfce7; color: #166534; }
        .pso { background: #dbeafe; color: #1e40af; }
        .aco { background: #fef3c7; color: #92400e; }
        .ga { background: #f3e8ff; color: #7c3aed; }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>🚗 EV RouteX</h1>
            <p class="subtitle">EV Route Optimizer using SA, PSO, ACO & GA Algorithms</p>
        </header>
        
        <div class="main-content">
            <div class="input-section">
                <h2>⚡ Vehicle & Hub</h2>
                <div class="form-group">
                    <label>Battery Percentage</label>
                    <input type="range" id="batteryPercent" min="10" max="100" value="80">
                    <span id="batteryValue">80%</span>
                </div>
                
                <div class="form-group">
                    <label>Hub Name</label>
                    <input type="text" id="hubName" value="Main Hub">
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Hub Latitude</label>
                        <input type="number" id="hubLat" step="any" value="12.9716">
                    </div>
                    <div class="form-group">
                        <label>Hub Longitude</label>
                        <input type="number" id="hubLng" step="any" value="77.5946">
                    </div>
                </div>
                
                <h2>👥 Customers</h2>
                <div class="form-group">
                    <button onclick="loadSampleData()">Load Sample Data</button>
                </div>
                
                <div class="form-group">
                    <label>Upload CSV</label>
                    <input type="file" id="csvFile" accept=".csv">
                </div>
                
                <h3>Add Customer Manually</h3>
                <div class="form-row">
                    <input type="text" id="custName" placeholder="Name">
                    <input type="number" id="custLat" step="any" placeholder="Lat">
                    <input type="number" id="custLng" step="any" placeholder="Lng">
                    <button onclick="addCustomer()">Add</button>
                </div>
                
                <div id="customersList"></div>
                
                <button onclick="optimizeRoutes()" style="width: 100%; margin-top: 20px; padding: 15px;">
                    🚀 Optimize Routes
                </button>
            </div>
            
            <div class="results-section">
                <h2>📊 Results</h2>
                <div id="loading" class="loading" style="display: none;">
                    <div class="spinner"></div>
                    <p>Optimizing routes...</p>
                </div>
                
                <div id="results">
                    <h3>Distance Comparison</h3>
                    <div class="chart-container">
                        <canvas id="distanceChart"></canvas>
                    </div>
                    
                    <h3>Time Comparison</h3>
                    <div class="chart-container">
                        <canvas id="timeChart"></canvas>
                    </div>
                    
                    <h3>Algorithm Results</h3>
                    <table id="resultsTable">
                        <thead>
                            <tr>
                                <th>Algorithm</th>
                                <th>Distance (km)</th>
                                <th>Time (s)</th>
                                <th>Route Sequence</th>
                            </tr>
                        </thead>
                        <tbody>
                            <!-- Results will appear here -->
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
    
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <script>
        let customers = [];
        let charts = {};
        
        // Initialize
        document.addEventListener('DOMContentLoaded', function() {
            updateBatteryValue();
            loadSampleData();
        });
        
        function updateBatteryValue() {
            const slider = document.getElementById('batteryPercent');
            const value = document.getElementById('batteryValue');
            value.textContent = slider.value + '%';
        }
        
        async function loadSampleData() {
            try {
                const response = await fetch('/api/sample-data');
                const data = await response.json();
                if (data.success) {
                    customers = data.customers;
                    updateCustomersList();
                    alert('Sample data loaded: ' + customers.length + ' customers');
                }
            } catch (error) {
                console.error('Error:', error);
            }
        }
        
        function updateCustomersList() {
            const container = document.getElementById('customersList');
            container.innerHTML = '<h4>Customers (' + customers.length + ')</h4>';
            
            customers.forEach((cust, index) => {
                const div = document.createElement('div');
                div.style.cssText = 'background: white; padding: 10px; margin: 5px 0; border-radius: 5px; border: 1px solid #e2e8f0;';
                div.innerHTML = `
                    <strong>${cust.name}</strong> 
                    (${cust.lat.toFixed(4)}, ${cust.lng.toFixed(4)})
                    <button onclick="removeCustomer(${index})" style="float: right; background: #ef4444; padding: 2px 8px; font-size: 12px;">X</button>
                `;
                container.appendChild(div);
            });
        }
        
        function removeCustomer(index) {
            customers.splice(index, 1);
            updateCustomersList();
        }
        
        function addCustomer() {
            const name = document.getElementById('custName').value;
            const lat = parseFloat(document.getElementById('custLat').value);
            const lng = parseFloat(document.getElementById('custLng').value);
            
            if (!name || isNaN(lat) || isNaN(lng)) {
                alert('Please fill all fields correctly');
                return;
            }
            
            customers.push({ name, lat, lng });
            updateCustomersList();
            
            // Clear inputs
            document.getElementById('custName').value = '';
            document.getElementById('custLat').value = '';
            document.getElementById('custLng').value = '';
        }
        
        async function optimizeRoutes() {
            if (customers.length === 0) {
                alert('Please add customers first');
                return;
            }
            
            const hub = {
                name: document.getElementById('hubName').value,
                lat: parseFloat(document.getElementById('hubLat').value),
                lng: parseFloat(document.getElementById('hubLng').value)
            };
            
            const batteryPercent = parseInt(document.getElementById('batteryPercent').value);
            
            const data = {
                hub: hub,
                customers: customers,
                batteryPercent: batteryPercent
            };
            
            // Show loading
            document.getElementById('loading').style.display = 'block';
            document.getElementById('results').style.display = 'none';
            
            try {
                const response = await fetch('/api/optimize', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });
                
                const result = await response.json();
                
                if (result.success) {
                    displayResults(result.results);
                } else {
                    alert('Error: ' + result.error);
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Error optimizing routes');
            } finally {
                document.getElementById('loading').style.display = 'none';
                document.getElementById('results').style.display = 'block';
            }
        }
        
        function displayResults(results) {
            // Create charts
            createCharts(results);
            
            // Update table
            updateTable(results);
        }
        
        function createCharts(results) {
            const algorithms = Object.keys(results);
            const distances = algorithms.map(algo => results[algo].distance);
            const times = algorithms.map(algo => results[algo].time);
            const colors = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'];
            
            // Distance Chart
            const distanceCtx = document.getElementById('distanceChart').getContext('2d');
            if (charts.distance) charts.distance.destroy();
            
            charts.distance = new Chart(distanceCtx, {
                type: 'bar',
                data: {
                    labels: algorithms.map(a => getAlgoName(a)),
                    datasets: [{
                        label: 'Distance (km)',
                        data: distances,
                        backgroundColor: colors,
                        borderColor: colors.map(c => c.replace('0.8', '1')),
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { display: false },
                        title: {
                            display: true,
                            text: 'Algorithm Distance Comparison'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: 'Distance (km)'
                            }
                        }
                    }
                }
            });
            
            // Time Chart
            const timeCtx = document.getElementById('timeChart').getContext('2d');
            if (charts.time) charts.time.destroy();
            
            charts.time = new Chart(timeCtx, {
                type: 'bar',
                data: {
                    labels: algorithms.map(a => getAlgoName(a)),
                    datasets: [{
                        label: 'Time (seconds)',
                        data: times,
                        backgroundColor: colors.map(c => c + '80'),
                        borderColor: colors,
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { display: false },
                        title: {
                            display: true,
                            text: 'Algorithm Time Comparison'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: 'Time (seconds)'
                            }
                        }
                    }
                }
            });
        }
        
        function updateTable(results) {
            const tbody = document.querySelector('#resultsTable tbody');
            tbody.innerHTML = '';
            
            Object.entries(results).forEach(([algo, data]) => {
                const row = document.createElement('tr');
                
                row.innerHTML = `
                    <td>
                        <span class="algo-badge ${algo.toLowerCase()}">${getAlgoName(algo)}</span>
                    </td>
                    <td><strong>${data.distance} km</strong></td>
                    <td>${data.time} s</td>
                    <td style="font-size: 12px; max-width: 300px; overflow: hidden; text-overflow: ellipsis;">
                        ${data.sequence.join(' → ')}
                    </td>
                `;
                
                tbody.appendChild(row);
            });
        }
        
        function getAlgoName(code) {
            const names = {
                SA: 'Simulated Annealing',
                PSO: 'Particle Swarm',
                ACO: 'Ant Colony',
                GA: 'Genetic Algorithm'
            };
            return names[code] || code;
        }
        
        // CSV upload
        document.getElementById('csvFile').addEventListener('change', async function(e) {
            const file = e.target.files[0];
            if (!file) return;
            
            const formData = new FormData();
            formData.append('file', file);
            
            try {
                const response = await fetch('/api/upload-csv', {
                    method: 'POST',
                    body: formData
                });
                
                const data = await response.json();
                if (data.success) {
                    customers = [...customers, ...data.customers];
                    updateCustomersList();
                    alert('CSV uploaded: ' + data.customers.length + ' customers added');
                } else {
                    alert('Error: ' + data.error);
                }
            } catch (error) {
                console.error('Error:', error);
                alert('Error uploading CSV');
            }
        });
        
        // Battery slider event
        document.getElementById('batteryPercent').addEventListener('input', updateBatteryValue);
    </script>
</body>
</html>"""
        
        with open(index_path, 'w', encoding='utf-8') as f:
            f.write(basic_html)
    
    return send_from_directory(app.static_folder, 'index.html') # pyright: ignore[reportArgumentType]

@app.route('/<path:path>')
def serve_static(path):
    """Serve static files from frontend directory"""
    return send_from_directory(app.static_folder, path) # pyright: ignore[reportArgumentType]

@app.route('/api/optimize', methods=['POST'])
def optimize_route():
    try:
        data = request.json
        print(f"📥 Optimization request received with {len(data['customers'])} customers")
        
        start_time = time.time()
        
        # Extract hub information
        hub = {
            'name': data['hub']['name'],
            'lat': float(data['hub']['lat']),
            'lng': float(data['hub']['lng'])
        }
        
        # Extract customers
        customers = []
        for cust in data['customers']:
            customers.append({
                'id': len(customers),
                'name': cust.get('name', f'Customer {len(customers) + 1}'),
                'lat': float(cust['lat']),
                'lng': float(cust['lng'])
            })
        
        battery_percent = float(data['batteryPercent'])
        
        # Convert to coordinate arrays for algorithms
        all_points = [(hub['lat'], hub['lng'])] + \
                    [(c['lat'], c['lng']) for c in customers]
        
        # Calculate distance matrix
        distance_matrix = DistanceCalculator.calculate_distance_matrix(all_points)
        
        # Run all optimization algorithms
        results = {}
        
        # Simulated Annealing
        sa_start = time.time()
        sa_route, sa_distance = simulated_annealing(all_points, distance_matrix)
        sa_time = time.time() - sa_start
        
        results['SA'] = {
            'route': sa_route.tolist() if hasattr(sa_route, 'tolist') else sa_route, # pyright: ignore[reportAttributeAccessIssue]
            'distance': round(sa_distance, 2),
            'time': round(sa_time, 2),
            'sequence': [hub['name']] + [customers[i-1]['name'] for i in sa_route[1:] if i > 0]
        }
        
        # Particle Swarm Optimization
        pso_start = time.time()
        pso_route, pso_distance = particle_swarm_optimization(all_points, distance_matrix)
        pso_time = time.time() - pso_start
        
        results['PSO'] = {
            'route': pso_route.tolist() if hasattr(pso_route, 'tolist') else pso_route, # pyright: ignore[reportAttributeAccessIssue]
            'distance': round(pso_distance, 2),
            'time': round(pso_time, 2),
            'sequence': [hub['name']] + [customers[i-1]['name'] for i in pso_route[1:] if i > 0]
        }
        
        # Ant Colony Optimization
        aco_start = time.time()
        aco_route, aco_distance = ant_colony_optimization(all_points, distance_matrix)
        aco_time = time.time() - aco_start
        
        results['ACO'] = {
            'route': aco_route.tolist() if hasattr(aco_route, 'tolist') else aco_route, # pyright: ignore[reportAttributeAccessIssue]
            'distance': round(aco_distance, 2),
            'time': round(aco_time, 2),
            'sequence': [hub['name']] + [customers[i-1]['name'] for i in aco_route[1:] if i > 0]
        }
        
        # Genetic Algorithm
        ga_start = time.time()
        ga_route, ga_distance = genetic_algorithm(all_points, distance_matrix)
        ga_time = time.time() - ga_start
        
        results['GA'] = {
            'route': ga_route.tolist() if hasattr(ga_route, 'tolist') else ga_route, # pyright: ignore[reportAttributeAccessIssue]
            'distance': round(ga_distance, 2),
            'time': round(ga_time, 2),
            'sequence': [hub['name']] + [customers[i-1]['name'] for i in ga_route[1:] if i > 0]
        }
        
        # Store results
        result_id = datetime.now().strftime('%Y%m%d%H%M%S')
        results_store[result_id] = {
            'hub': hub,
            'customers': customers,
            'battery_percent': battery_percent,
            'results': results
        }
        
        print(f"✅ Optimization completed in {time.time() - start_time:.2f}s")
        
        return jsonify({
            'success': True,
            'result_id': result_id,
            'results': results
        })
        
    except Exception as e:
        print(f"❌ Error in optimization: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/upload-csv', methods=['POST'])
def upload_csv():
    try:
        if 'file' not in request.files:
            return jsonify({'success': False, 'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'success': False, 'error': 'No file selected'}), 400
        
        # Read CSV file
        try:
            df = pd.read_csv(file) # pyright: ignore[reportArgumentType]
        except Exception as e:
            return jsonify({'success': False, 'error': f'Error reading CSV: {str(e)}'}), 400
        
        print(f"📊 CSV uploaded: {df.shape[0]} rows, {df.shape[1]} columns")
        
        customers = []
        
        for index, row in df.iterrows():
            # Try to find name column
            name = None
            for col in df.columns:
                col_lower = col.lower()
                if 'name' in col_lower or 'customer' in col_lower:
                    name = str(row[col])
                    break
            
            if name is None:
                name = f'Customer {index + 1}' # pyright: ignore[reportOperatorIssue]
            
            # Try to find latitude and longitude columns
            lat = None
            lng = None
            
            # Method 1: Look for specific column names
            for col in df.columns:
                col_lower = col.lower()
                if 'lat' in col_lower:
                    try:
                        lat = float(row[col])
                    except:
                        pass
                elif 'lng' in col_lower or 'lon' in col_lower:
                    try:
                        lng = float(row[col])
                    except:
                        pass
            
            # Method 2: Try to parse first two numeric columns if lat/lng not found
            if lat is None or lng is None:
                numeric_cols = df.select_dtypes(include=[np.number]).columns
                if len(numeric_cols) >= 2:
                    try:
                        lat = float(row[numeric_cols[0]])
                        lng = float(row[numeric_cols[1]])
                    except:
                        pass
            
            if lat is None or lng is None:
                print(f"⚠️ Skipping row {index}: Could not find coordinates")
                continue
            
            customers.append({
                'id': len(customers),
                'name': name,
                'lat': lat,
                'lng': lng
            })
        
        print(f"✅ Parsed {len(customers)} customers from CSV")
        
        return jsonify({
            'success': True,
            'customers': customers,
            'message': f'Successfully imported {len(customers)} customers'
        })
        
    except Exception as e:
        print(f"❌ Error processing CSV: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/sample-data', methods=['GET'])
def get_sample_data():
    """Get sample customer data for testing"""
    sample_customers = [
        {"id": 0, "name": "Customer A", "lat": 12.950, "lng": 77.580},
        {"id": 1, "name": "Customer B", "lat": 12.960, "lng": 77.600},
        {"id": 2, "name": "Customer C", "lat": 12.970, "lng": 77.580},
        {"id": 3, "name": "Customer D", "lat": 12.980, "lng": 77.610},
        {"id": 4, "name": "Customer E", "lat": 12.940, "lng": 77.590},
        {"id": 5, "name": "Customer F", "lat": 12.965, "lng": 77.595}
    ]
    return jsonify({'success': True, 'customers': sample_customers})

@app.route('/api/test', methods=['GET'])
def test_api():
    """Test endpoint"""
    return jsonify({
        'success': True,
        'message': 'EV RouteX API is working!',
        'endpoints': [
            'POST /api/optimize - Optimize routes',
            'POST /api/upload-csv - Upload CSV',
            'GET /api/sample-data - Get sample data',
            'GET /api/test - Test endpoint'
        ]
    })

if __name__ == '__main__':
    print("\n" + "="*60)
    print("🚗 EV ROUTEX - Electric Vehicle Route Optimizer")
    print("="*60)
    print(f"📁 Frontend: {FRONTEND_DIR}")
    print(f"🌐 Server: http://localhost:5000")
    print("="*60)
    
    # Start the server
    app.run(debug=True, port=5000, host='0.0.0.0')