// EV RouteX - Main JavaScript File
let customers = [];
let currentResults = null;
let charts = {};
let map = null;
let markers = [];
let routes = [];

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Initialize battery slider
    const batterySlider = document.getElementById('batteryPercent');
    const batteryValue = document.getElementById('batteryValue');
    
    batterySlider.addEventListener('input', function() {
        const value = this.value;
        batteryValue.textContent = value + '%';
        updateBatteryColor(value);
    });

    // Initialize CSV upload
    const csvFileInput = document.getElementById('csvFile');
    if (csvFileInput) {
        csvFileInput.addEventListener('change', handleFileUpload);
    }

    // Initialize map if element exists
    if (document.getElementById('map')) {
        initMap();
    }

    // Load sample data
    loadSampleData();
    
    // Add keyboard support for adding customers
    document.getElementById('custName')?.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') addCustomer();
    });
    document.getElementById('custLat')?.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') addCustomer();
    });
    document.getElementById('custLng')?.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') addCustomer();
    });
}

function updateBatteryColor(percentage) {
    const slider = document.getElementById('batteryPercent');
    const value = parseInt(percentage);
    
    if (value < 30) {
        slider.style.background = `linear-gradient(90deg, #ef4444 0%, #f97316 ${value}%, #cbd5e1 ${value}%)`;
    } else if (value < 60) {
        slider.style.background = `linear-gradient(90deg, #f59e0b 0%, #eab308 ${value}%, #cbd5e1 ${value}%)`;
    } else {
        slider.style.background = `linear-gradient(90deg, #10b981 0%, #22c55e ${value}%, #cbd5e1 ${value}%)`;
    }
}

// Initialize Leaflet map
function initMap() {
    if (!document.getElementById('map')) return;
    
    try {
        map = L.map('map').setView([12.9716, 77.5946], 13);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
        }).addTo(map);
        
        console.log('Map initialized successfully');
    } catch (error) {
        console.error('Error initializing map:', error);
    }
}

// Load sample data from API
async function loadSampleData() {
    try {
        showLoading('Loading sample data...');
        
        const response = await fetch('/api/sample-data');
        const data = await response.json();
        
        if (data.success) {
            customers = data.customers;
            updateCustomersTable();
            showMessage('Sample data loaded successfully!', 'success');
            updateMapMarkers();
        } else {
            showMessage('Error loading sample data: ' + data.error, 'error');
        }
    } catch (error) {
        console.error('Error loading sample data:', error);
        // Fallback to local sample data
        loadLocalSampleData();
    } finally {
        hideLoading();
    }
}

// Load local sample data if API fails
function loadLocalSampleData() {
    customers = [
        { id: 0, name: "Customer A", lat: 12.950, lng: 77.580 },
        { id: 1, name: "Customer B", lat: 12.960, lng: 77.600 },
        { id: 2, name: "Customer C", lat: 12.970, lng: 77.580 },
        { id: 3, name: "Customer D", lat: 12.980, lng: 77.610 },
        { id: 4, name: "Customer E", lat: 12.940, lng: 77.590 },
        { id: 5, name: "Customer F", lat: 12.965, lng: 77.595 }
    ];
    
    updateCustomersTable();
    showMessage('Loaded local sample data', 'info');
    updateMapMarkers();
}

// Handle CSV file upload
async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
        showMessage('Please upload a CSV file', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
        showLoading('Uploading CSV file...');
        
        const response = await fetch('/api/upload-csv', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.success) {
            customers = [...customers, ...data.customers];
            updateCustomersTable();
            showMessage(`Successfully uploaded ${data.customers.length} customers from CSV`, 'success');
            updateMapMarkers();
        } else {
            showMessage('Error uploading CSV: ' + data.error, 'error');
        }
    } catch (error) {
        console.error('Error uploading CSV:', error);
        showMessage('Error uploading CSV file. Please check your connection.', 'error');
    } finally {
        hideLoading();
        // Clear file input
        event.target.value = '';
    }
}

// Add customer manually
function addCustomer() {
    const nameInput = document.getElementById('custName');
    const latInput = document.getElementById('custLat');
    const lngInput = document.getElementById('custLng');
    
    if (!nameInput || !latInput || !lngInput) return;
    
    const name = nameInput.value.trim();
    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);

    if (!name) {
        showMessage('Please enter customer name', 'error');
        nameInput.focus();
        return;
    }

    if (isNaN(lat) || lat < -90 || lat > 90) {
        showMessage('Please enter valid latitude (-90 to 90)', 'error');
        latInput.focus();
        return;
    }

    if (isNaN(lng) || lng < -180 || lng > 180) {
        showMessage('Please enter valid longitude (-180 to 180)', 'error');
        lngInput.focus();
        return;
    }

    // Check for duplicate coordinates
    const duplicate = customers.find(c => 
        Math.abs(c.lat - lat) < 0.0001 && Math.abs(c.lng - lng) < 0.0001
    );
    
    if (duplicate) {
        showMessage('A customer with similar coordinates already exists', 'warning');
    }

    customers.push({
        id: customers.length,
        name: name,
        lat: lat,
        lng: lng
    });

    // Clear inputs
    nameInput.value = '';
    latInput.value = '';
    lngInput.value = '';

    updateCustomersTable();
    updateMapMarkers();
    showMessage('Customer added successfully!', 'success');
    
    // Focus back to name input
    nameInput.focus();
}

// Update customers table
function updateCustomersTable() {
    const tbody = document.getElementById('customersList');
    const customerCount = document.getElementById('customerCount');
    const headerCustomers = document.getElementById('headerCustomers');

    if (!tbody) return;

    tbody.innerHTML = '';
    
    if (customers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; color: #6b7280; padding: 20px;">
                    No customers added yet. Add customers manually or upload a CSV file.
                </td>
            </tr>
        `;
    } else {
        customers.forEach((customer, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${customer.name}</strong></td>
                <td>${customer.lat.toFixed(6)}</td>
                <td>${customer.lng.toFixed(6)}</td>
                <td>
                    <button onclick="removeCustomer(${index})" class="btn-danger" style="padding: 5px 10px; font-size: 12px;">
                        <i class="fas fa-trash"></i> Remove
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    if (customerCount) customerCount.textContent = customers.length;
    if (headerCustomers) headerCustomers.textContent = customers.length;
}

// Update map markers
function updateMapMarkers() {
    if (!map) return;
    
    // Clear existing markers
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    
    // Clear existing routes
    routes.forEach(route => map.removeLayer(route));
    routes = [];

    // Get hub coordinates
    const hubLat = parseFloat(document.getElementById('hubLat')?.value || 12.9716);
    const hubLng = parseFloat(document.getElementById('hubLng')?.value || 77.5946);
    const hubName = document.getElementById('hubName')?.value || 'Main Hub';

    // Add hub marker
    const hubMarker = L.marker([hubLat, hubLng], {
        icon: L.divIcon({
            className: 'hub-marker',
            html: '<div style="background: #2563eb; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"><i class="fas fa-warehouse"></i></div>',
            iconSize: [32, 32],
            iconAnchor: [16, 16]
        })
    }).addTo(map);
    
    hubMarker.bindPopup(`
        <div style="text-align: center;">
            <strong><i class="fas fa-warehouse"></i> ${hubName}</strong><br>
            Hub Location<br>
            Lat: ${hubLat.toFixed(6)}<br>
            Lng: ${hubLng.toFixed(6)}
        </div>
    `);
    
    markers.push(hubMarker);

    // Add customer markers
    customers.forEach((customer, index) => {
        const marker = L.marker([customer.lat, customer.lng], {
            icon: L.divIcon({
                className: 'customer-marker',
                html: `<div style="background: #10b981; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3); font-weight: bold;">${index + 1}</div>`,
                iconSize: [28, 28],
                iconAnchor: [14, 14]
            })
        }).addTo(map);
        
        marker.bindPopup(`
            <div style="text-align: center;">
                <strong><i class="fas fa-user"></i> ${customer.name}</strong><br>
                Customer #${index + 1}<br>
                Lat: ${customer.lat.toFixed(6)}<br>
                Lng: ${customer.lng.toFixed(6)}
            </div>
        `);
        
        markers.push(marker);
    });

    // Fit map to show all markers
    if (markers.length > 0) {
        const bounds = L.latLngBounds(
            markers.map(marker => marker.getLatLng())
        );
        map.fitBounds(bounds, { padding: [50, 50] });
    }
}

// Remove customer
function removeCustomer(index) {
    if (index < 0 || index >= customers.length) return;
    
    const customerName = customers[index].name;
    
    if (confirm(`Are you sure you want to remove "${customerName}"?`)) {
        customers.splice(index, 1);
        updateCustomersTable();
        updateMapMarkers();
        showMessage(`"${customerName}" removed successfully`, 'info');
    }
}

// Clear all customers
function clearCustomers() {
    if (customers.length === 0) {
        showMessage('No customers to clear', 'info');
        return;
    }

    if (confirm(`Are you sure you want to remove all ${customers.length} customers?`)) {
        customers = [];
        updateCustomersTable();
        updateMapMarkers();
        showMessage('All customers cleared', 'info');
    }
}

// Clear all data
function clearAll() {
    if (confirm('Are you sure you want to clear everything? This will remove all customers and results.')) {
        customers = [];
        currentResults = null;
        
        // Clear tables
        updateCustomersTable();
        const resultsTable = document.getElementById('resultsTable');
        if (resultsTable) resultsTable.innerHTML = '';
        
        // Clear charts
        Object.values(charts).forEach(chart => {
            if (chart) chart.destroy();
        });
        charts = {};
        
        // Clear map
        if (map) {
            markers.forEach(marker => map.removeLayer(marker));
            markers = [];
            routes.forEach(route => map.removeLayer(route));
            routes = [];
        }
        
        // Reset form
        document.getElementById('batteryPercent').value = 80;
        document.getElementById('batteryValue').textContent = '80%';
        updateBatteryColor(80);
        
        // Clear results display
        const bestAlgorithmDiv = document.getElementById('bestAlgorithm');
        if (bestAlgorithmDiv) {
            bestAlgorithmDiv.innerHTML = '<h3>🏆 Best Algorithm</h3><p>Waiting for optimization...</p>';
        }
        
        const routeSummaryDiv = document.getElementById('routeSummary');
        if (routeSummaryDiv) {
            routeSummaryDiv.innerHTML = '<h3>📋 Route Summary</h3><p>No results yet</p>';
        }
        
        showMessage('All data cleared', 'info');
    }
}

// Get selected algorithms
function getSelectedAlgorithms() {
    const selected = [];
    
    if (document.getElementById('algoSA')?.checked) selected.push('SA');
    if (document.getElementById('algoPSO')?.checked) selected.push('PSO');
    if (document.getElementById('algoACO')?.checked) selected.push('ACO');
    if (document.getElementById('algoGA')?.checked) selected.push('GA');
    
    return selected;
}

// Optimize routes
async function optimizeRoutes() {
    if (customers.length === 0) {
        showMessage('Please add at least one customer', 'error');
        return;
    }

    const selectedAlgorithms = getSelectedAlgorithms();
    
    if (selectedAlgorithms.length === 0) {
        showMessage('Please select at least one algorithm', 'error');
        return;
    }

    const hub = {
        name: document.getElementById('hubName')?.value || 'Main Hub',
        lat: parseFloat(document.getElementById('hubLat')?.value || 12.9716),
        lng: parseFloat(document.getElementById('hubLng')?.value || 77.5946)
    };

    const batteryPercent = parseInt(document.getElementById('batteryPercent')?.value || 80);

    const data = {
        hub: hub,
        customers: customers,
        batteryPercent: batteryPercent
        // Note: Backend runs all algorithms by default
    };

    try {
        showLoading('Optimizing routes with ' + selectedAlgorithms.length + ' algorithms...');
        
        const response = await fetch('/api/optimize', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            // Filter results based on selected algorithms
            const filteredResults = {};
            selectedAlgorithms.forEach(algo => {
                if (result.results[algo]) {
                    filteredResults[algo] = result.results[algo];
                }
            });
            
            currentResults = filteredResults;
            displayResults(filteredResults);
            showMessage('Routes optimized successfully!', 'success');
        } else {
            showMessage('Error: ' + result.error, 'error');
        }
    } catch (error) {
        console.error('Error optimizing routes:', error);
        showMessage('Network error. Please try again.', 'error');
        
        // Show dummy results for testing
        showDummyResults();
    } finally {
        hideLoading();
    }
}

// Display results
function displayResults(results) {
    // Create charts
    createCharts(results);
    
    // Update results table
    updateResultsTable(results);
    
    // Update summary
    updateSummary(results);
    
    // Update map with routes
    updateMapWithRoutes(results);
    
    // Switch to charts tab
    switchTab('charts');
}

// Create charts
function createCharts(results) {
    const algorithms = Object.keys(results);
    const algorithmNames = {
        'SA': 'Simulated Annealing',
        'PSO': 'Particle Swarm',
        'ACO': 'Ant Colony',
        'GA': 'Genetic Algorithm'
    };
    
    const distances = algorithms.map(algo => results[algo].distance);
    const times = algorithms.map(algo => results[algo].time);
    const colors = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'];

    // Destroy existing charts
    if (charts.distance) charts.distance.destroy();
    if (charts.time) charts.time.destroy();
    if (charts.summary) charts.summary.destroy();

    // Distance Chart
    const distanceCanvas = document.getElementById('distanceChart');
    if (distanceCanvas) {
        const distanceCtx = distanceCanvas.getContext('2d');
        charts.distance = new Chart(distanceCtx, {
            type: 'bar',
            data: {
                labels: algorithms.map(a => algorithmNames[a]),
                datasets: [{
                    label: 'Distance (km)',
                    data: distances,
                    backgroundColor: colors.slice(0, algorithms.length),
                    borderColor: colors.slice(0, algorithms.length).map(c => c.replace('0.8', '1')),
                    borderWidth: 2,
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    title: {
                        display: true,
                        text: 'Algorithm Distance Comparison',
                        font: { size: 16 }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Distance: ${context.raw} km`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Distance (km)'
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    // Time Chart
    const timeCanvas = document.getElementById('timeChart');
    if (timeCanvas) {
        const timeCtx = timeCanvas.getContext('2d');
        charts.time = new Chart(timeCtx, {
            type: 'bar',
            data: {
                labels: algorithms.map(a => algorithmNames[a]),
                datasets: [{
                    label: 'Time (seconds)',
                    data: times,
                    backgroundColor: colors.slice(0, algorithms.length).map(c => c + '80'),
                    borderColor: colors.slice(0, algorithms.length),
                    borderWidth: 2,
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    title: {
                        display: true,
                        text: 'Algorithm Time Comparison',
                        font: { size: 16 }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Time: ${context.raw} seconds`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Time (seconds)'
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    // Summary Chart (Radar)
    const summaryCanvas = document.getElementById('summaryChart');
    if (summaryCanvas) {
        const summaryCtx = summaryCanvas.getContext('2d');
        
        // Calculate normalized scores
        const maxDistance = Math.max(...distances);
        const minDistance = Math.min(...distances);
        const maxTime = Math.max(...times);
        const minTime = Math.min(...times);
        
        const radarData = algorithms.map((algo, index) => {
            const data = results[algo];
            // Normalize scores (higher is better)
            const distanceScore = 10 * (1 - (data.distance - minDistance) / (maxDistance - minDistance || 1));
            const timeScore = 10 * (1 - (data.time - minTime) / (maxTime - minTime || 1));
            const efficiencyScore = (distanceScore + timeScore) / 2;
            const routeScore = Math.min(10, data.sequence.length * 2);
            
            return {
                label: algorithmNames[algo],
                data: [distanceScore, timeScore, efficiencyScore, routeScore],
                backgroundColor: colors[index] + '20',
                borderColor: colors[index],
                borderWidth: 2,
                pointBackgroundColor: colors[index]
            };
        });

        charts.summary = new Chart(summaryCtx, {
            type: 'radar',
            data: {
                labels: ['Distance Score', 'Time Score', 'Efficiency', 'Route Complexity'],
                datasets: radarData
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Algorithm Performance Radar',
                        font: { size: 16 }
                    },
                    legend: {
                        position: 'bottom'
                    }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 10,
                        ticks: {
                            stepSize: 2
                        }
                    }
                }
            }
        });
    }
}

// Update results table
function updateResultsTable(results) {
    const tbody = document.getElementById('resultsTableBody') || document.getElementById('resultsTable')?.querySelector('tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    const algorithmNames = {
        'SA': 'Simulated Annealing',
        'PSO': 'Particle Swarm',
        'ACO': 'Ant Colony',
        'GA': 'Genetic Algorithm'
    };

    const badgeClasses = {
        'SA': 'badge-sa',
        'PSO': 'badge-pso',
        'ACO': 'badge-aco',
        'GA': 'badge-ga'
    };

    // Find best algorithm (minimum distance)
    let bestDistance = Infinity;
    let bestAlgo = null;
    
    Object.entries(results).forEach(([algo, data]) => {
        if (data.distance < bestDistance) {
            bestDistance = data.distance;
            bestAlgo = algo;
        }
    });

    Object.entries(results).forEach(([algo, data]) => {
        const isBest = algo === bestAlgo;
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>
                <span class="algo-badge ${badgeClasses[algo]}">${algorithmNames[algo]}</span>
                ${isBest ? '<span style="color: gold; margin-left: 5px;">🏆</span>' : ''}
            </td>
            <td><strong>${data.distance} km</strong></td>
            <td>${data.time} s</td>
            <td style="font-size: 0.9rem; max-width: 300px;">
                <div style="max-height: 60px; overflow-y: auto; padding: 5px; background: #f9fafb; border-radius: 4px;">
                    ${data.sequence.join(' → ')}
                </div>
            </td>
            <td>
                <span style="color: ${isBest ? '#10b981' : '#64748b'}; font-weight: ${isBest ? 'bold' : 'normal'}">
                    ${isBest ? 'BEST' : 'Good'}
                </span>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Update summary
function updateSummary(results) {
    const bestAlgorithmDiv = document.getElementById('bestAlgorithm');
    const routeSummaryDiv = document.getElementById('routeSummary');
    
    if (!bestAlgorithmDiv && !routeSummaryDiv) return;

    // Find best algorithm
    let bestDistance = Infinity;
    let bestAlgo = null;
    let totalDistance = 0;
    let totalTime = 0;
    
    Object.entries(results).forEach(([algo, data]) => {
        totalDistance += data.distance;
        totalTime += data.time;
        
        if (data.distance < bestDistance) {
            bestDistance = data.distance;
            bestAlgo = algo;
        }
    });

    const algorithmNames = {
        'SA': 'Simulated Annealing',
        'PSO': 'Particle Swarm',
        'ACO': 'Ant Colony',
        'GA': 'Genetic Algorithm'
    };

    if (bestAlgorithmDiv) {
        bestAlgorithmDiv.innerHTML = `
            <h3>🏆 Best Algorithm</h3>
            <div style="background: linear-gradient(135deg, #ffd700, #ffa500); padding: 15px; border-radius: 8px; margin-top: 10px;">
                <h4 style="color: #7c2d12; margin-bottom: 5px;">${algorithmNames[bestAlgo]}</h4>
                <p style="margin: 5px 0;"><strong>Distance:</strong> ${bestDistance} km</p>
                <p style="margin: 5px 0;"><strong>Time:</strong> ${results[bestAlgo].time} seconds</p>
                <p style="margin: 5px 0; font-size: 0.9rem; color: #7c2d12;">
                    <i class="fas fa-trophy"></i> Best performing algorithm
                </p>
            </div>
        `;
    }

    if (routeSummaryDiv) {
        const avgDistance = totalDistance / Object.keys(results).length;
        const avgTime = totalTime / Object.keys(results).length;
        const batteryPercent = parseInt(document.getElementById('batteryPercent')?.value || 80);
        const estimatedRange = (batteryPercent / 100) * 300; // Assuming 300km full range
        const batteryUsed = (bestDistance / estimatedRange) * 100;

        routeSummaryDiv.innerHTML = `
            <h3>📋 Route Summary</h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-top: 10px;">
                <div style="background: #f3f4f6; padding: 10px; border-radius: 6px; text-align: center;">
                    <div style="font-size: 0.8rem; color: #6b7280;">Total Customers</div>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #1f2937;">${customers.length}</div>
                </div>
                <div style="background: #f3f4f6; padding: 10px; border-radius: 6px; text-align: center;">
                    <div style="font-size: 0.8rem; color: #6b7280;">Avg Distance</div>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #1f2937;">${avgDistance.toFixed(1)} km</div>
                </div>
                <div style="background: #f3f4f6; padding: 10px; border-radius: 6px; text-align: center;">
                    <div style="font-size: 0.8rem; color: #6b7280;">Avg Time</div>
                    <div style="font-size: 1.5rem; font-weight: bold; color: #1f2937;">${avgTime.toFixed(1)} s</div>
                </div>
                <div style="background: #f3f4f6; padding: 10px; border-radius: 6px; text-align: center;">
                    <div style="font-size: 0.8rem; color: #6b7280;">Battery Used</div>
                    <div style="font-size: 1.5rem; font-weight: bold; color: ${batteryUsed > 80 ? '#ef4444' : batteryUsed > 50 ? '#f59e0b' : '#10b981'}">${batteryUsed.toFixed(1)}%</div>
                </div>
            </div>
        `;
    }
}

// Update map with routes
function updateMapWithRoutes(results) {
    if (!map || !results) return;
    
    // Clear existing routes
    routes.forEach(route => map.removeLayer(route));
    routes = [];

    // Get hub coordinates
    const hubLat = parseFloat(document.getElementById('hubLat')?.value || 12.9716);
    const hubLng = parseFloat(document.getElementById('hubLng')?.value || 77.5946);

    const routeColors = {
        'SA': '#10b981',
        'PSO': '#3b82f6',
        'ACO': '#f59e0b',
        'GA': '#8b5cf6'
    };

    Object.entries(results).forEach(([algo, data]) => {
        const routeCoordinates = [];
        
        // Start from hub
        routeCoordinates.push([hubLat, hubLng]);
        
        // Add customers in route order
        data.route.forEach(pointIndex => {
            if (pointIndex > 0 && pointIndex - 1 < customers.length) {
                const customer = customers[pointIndex - 1];
                routeCoordinates.push([customer.lat, customer.lng]);
            }
        });
        
        // Return to hub
        routeCoordinates.push([hubLat, hubLng]);
        
        // Draw the route
        const polyline = L.polyline(routeCoordinates, {
            color: routeColors[algo],
            weight: 4,
            opacity: 0.7,
            lineCap: 'round',
            lineJoin: 'round'
        }).addTo(map);
        
        routes.push(polyline);
        
        // Add direction arrows along the route
        addDirectionArrows(routeCoordinates, routeColors[algo], algo);
    });

    // Fit map to show all markers and routes
    const allPoints = [];
    markers.forEach(marker => allPoints.push(marker.getLatLng()));
    routes.forEach(route => {
        route.getLatLngs().forEach(point => {
            if (Array.isArray(point) && point.length === 2) {
                allPoints.push(point);
            }
        });
    });
    
    if (allPoints.length > 0) {
        const bounds = L.latLngBounds(allPoints);
        map.fitBounds(bounds.pad(0.1));
    }
}

// Add direction arrows to route
function addDirectionArrows(coordinates, color, algo) {
    for (let i = 0; i < coordinates.length - 1; i++) {
        const start = coordinates[i];
        const end = coordinates[i + 1];
        
        // Calculate midpoint
        const midLat = (start[0] + end[0]) / 2;
        const midLng = (start[1] + end[1]) / 2;
        
        // Calculate bearing (angle)
        const y = Math.sin(end[1] - start[1]) * Math.cos(end[0]);
        const x = Math.cos(start[0]) * Math.sin(end[0]) - 
                 Math.sin(start[0]) * Math.cos(end[0]) * Math.cos(end[1] - start[1]);
        const bearing = Math.atan2(y, x) * (180 / Math.PI);
        
        const arrow = L.marker([midLat, midLng], {
            icon: L.divIcon({
                className: 'direction-arrow',
                html: `<div style="transform: rotate(${bearing}deg); color: ${color}; font-size: 20px;">➤</div>`,
                iconSize: [20, 20],
                iconAnchor: [10, 10]
            })
        }).addTo(map);
        
        routes.push(arrow);
    }
}

// Switch tabs
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all buttons
    document.querySelectorAll('.tab').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    const tabElement = document.getElementById(tabName + 'Tab');
    if (tabElement) {
        tabElement.classList.add('active');
    }
    
    // Activate selected button
    document.querySelectorAll('.tab').forEach(btn => {
        if (btn.textContent.includes(tabName.charAt(0).toUpperCase() + tabName.slice(1))) {
            btn.classList.add('active');
        }
    });
    
    // If switching to map tab and we have results, update map
    if (tabName === 'map' && currentResults && map) {
        updateMapWithRoutes(currentResults);
    }
}

// Show dummy results for testing
function showDummyResults() {
    const dummyResults = {
        'SA': {
            distance: 45.3,
            time: 2.1,
            sequence: ['Main Hub', 'Customer A', 'Customer B', 'Customer C', 'Main Hub'],
            route: [0, 1, 2, 3, 0]
        },
        'PSO': {
            distance: 42.8,
            time: 1.8,
            sequence: ['Main Hub', 'Customer C', 'Customer A', 'Customer B', 'Main Hub'],
            route: [0, 3, 1, 2, 0]
        },
        'ACO': {
            distance: 48.1,
            time: 3.2,
            sequence: ['Main Hub', 'Customer B', 'Customer C', 'Customer A', 'Main Hub'],
            route: [0, 2, 3, 1, 0]
        },
        'GA': {
            distance: 44.5,
            time: 2.5,
            sequence: ['Main Hub', 'Customer A', 'Customer C', 'Customer B', 'Main Hub'],
            route: [0, 1, 3, 2, 0]
        }
    };

    // Filter based on selected algorithms
    const selectedAlgorithms = getSelectedAlgorithms();
    const finalResults = {};
    
    selectedAlgorithms.forEach(algo => {
        if (dummyResults[algo]) {
            finalResults[algo] = dummyResults[algo];
        }
    });

    if (selectedAlgorithms.length === 0) {
        // If no algorithms selected, show all
        Object.assign(finalResults, dummyResults);
    }

    currentResults = finalResults;
    displayResults(finalResults);
    showMessage('Showing test results (backend not responding)', 'info');
}

// Show loading overlay
function showLoading(message = 'Loading...') {
    const loadingDiv = document.getElementById('loadingOverlay') || document.getElementById('loading');
    if (!loadingDiv) return;
    
    const progressText = loadingDiv.querySelector('#progressText') || loadingDiv.querySelector('p');
    if (progressText) {
        progressText.textContent = message;
    }
    
    loadingDiv.style.display = 'flex';
}

// Hide loading overlay
function hideLoading() {
    const loadingDiv = document.getElementById('loadingOverlay') || document.getElementById('loading');
    if (loadingDiv) {
        loadingDiv.style.display = 'none';
    }
}

// Show message
function showMessage(message, type = 'info') {
    // Remove existing messages
    const existingMessages = document.querySelectorAll('.message, .toast');
    existingMessages.forEach(msg => {
        if (msg.parentNode) {
            msg.remove();
        }
    });

    // Create message element
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    
    const icons = {
        'success': '✓',
        'error': '✗',
        'warning': '⚠',
        'info': 'ℹ'
    };
    
    messageDiv.innerHTML = `
        <span style="margin-right: 10px; font-size: 1.2em;">${icons[type] || 'ℹ'}</span>
        <span>${message}</span>
    `;
    
    // Add styles if not already added
    if (!document.querySelector('#message-styles')) {
        const style = document.createElement('style');
        style.id = 'message-styles';
        style.textContent = `
            .message {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 15px 20px;
                border-radius: 8px;
                color: white;
                font-weight: bold;
                z-index: 1000;
                display: flex;
                align-items: center;
                animation: slideIn 0.3s ease;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                min-width: 300px;
                max-width: 400px;
            }
            .message.success { background: linear-gradient(135deg, #10b981, #059669); }
            .message.error { background: linear-gradient(135deg, #ef4444, #dc2626); }
            .message.warning { background: linear-gradient(135deg, #f59e0b, #d97706); }
            .message.info { background: linear-gradient(135deg, #3b82f6, #2563eb); }
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(messageDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.remove();
        }
    }, 5000);
}

// Export results to CSV
function exportResults() {
    if (!currentResults) {
        showMessage('No results to export', 'error');
        return;
    }

    const headers = ['Algorithm', 'Distance (km)', 'Time (s)', 'Route Sequence'];
    const rows = Object.entries(currentResults).map(([algo, data]) => [
        algo,
        data.distance,
        data.time,
        data.sequence.join(' -> ')
    ]);

    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ev-routex-results-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showMessage('Results exported to CSV', 'success');
}

// Initialize battery color on load
if (document.getElementById('batteryPercent')) {
    updateBatteryColor(document.getElementById('batteryPercent').value);
}

// Make functions available globally
window.loadSampleData = loadSampleData;
window.addCustomer = addCustomer;
window.removeCustomer = removeCustomer;
window.clearCustomers = clearCustomers;
window.clearAll = clearAll;
window.optimizeRoutes = optimizeRoutes;
window.switchTab = switchTab;
window.exportResults = exportResults;