require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const Geocoder = require('./utils/geocoder');
const RouteOptimizer = require('./utils/algorithms');

const app = express();
const upload = multer({ dest: 'uploads/' });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize geocoder
const geocoder = new Geocoder(process.env.GEOCODING_API_KEY);

// Routes
app.post('/api/optimize', async (req, res) => {
    try {
        const { batteryPercentage, customers } = req.body;
        
        if (!customers || customers.length === 0) {
            return res.status(400).json({ error: 'No customers provided' });
        }

        // Prepare addresses for geocoding
        const addresses = customers.map(c => c.address);
        
        // Geocode all addresses
        const geocodedResults = await geocoder.batchGeocode(addresses);
        
        // Add depot (starting point) at index 0
        const coordinates = [
            { lat: 28.6139, lng: 77.2090, name: 'Depot (Delhi)' } // Example depot
        ];
        
        const customerData = customers.map((customer, index) => {
            const geocoded = geocodedResults[index];
            if (geocoded.error) {
                throw new Error(geocoded.error);
            }
            return {
                ...customer,
                ...geocoded,
                index: index + 1 // Offset by 1 for depot
            };
        });

        customerData.forEach(customer => {
            coordinates.push({
                lat: customer.lat,
                lng: customer.lng,
                name: customer.name
            });
        });

        // Run all optimization algorithms
        const optimizer = new RouteOptimizer(coordinates);
        
        const results = {
            aco: optimizer.aco(),
            pso: optimizer.pso(),
            ga: optimizer.ga(),
            sa: optimizer.sa()
        };

        // Prepare response
        const response = {
            batteryPercentage,
            coordinates,
            customerData,
            algorithms: results,
            summary: Object.entries(results).map(([name, data]) => ({
                algorithm: name.toUpperCase(),
                route: data.route,
                distance: data.distance.toFixed(2),
                time: (data.time * 60).toFixed(2) // Convert to minutes
            }))
        };

        res.json(response);

    } catch (error) {
        console.error('Optimization error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/upload-csv', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const customers = [];
        
        await new Promise((resolve, reject) => {
            fs.createReadStream(req.file.path)
                .pipe(csv())
                .on('data', (row) => {
                    if (row.name && row.address) {
                        customers.push({
                            name: row.name.trim(),
                            address: row.address.trim() + ', India'
                        });
                    }
                })
                .on('end', resolve)
                .on('error', reject);
        });

        // Clean up uploaded file
        fs.unlinkSync(req.file.path);

        res.json({ customers });

    } catch (error) {
        console.error('CSV upload error:', error);
        res.status(500).json({ error: 'Failed to process CSV file' });
    }
});

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../frontend')));
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend', 'index.html'));
    });
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});