const axios = require('axios');

class Geocoder {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.baseUrl = 'https://api.opencagedata.com/geocode/v1/json';
    }

    async geocodeAddress(address) {
        try {
            const response = await axios.get(this.baseUrl, {
                params: {
                    q: address + ', India',
                    key: this.apiKey,
                    no_annotations: 1,
                    limit: 1
                }
            });

            if (response.data.results.length > 0) {
                const result = response.data.results[0];
                return {
                    lat: result.geometry.lat,
                    lng: result.geometry.lng,
                    formatted: result.formatted
                };
            }
            throw new Error('Address not found');
        } catch (error) {
            console.error('Geocoding error:', error.message);
            throw error;
        }
    }

    async batchGeocode(addresses) {
        const results = [];
        for (const address of addresses) {
            try {
                const geocoded = await this.geocodeAddress(address);
                results.push(geocoded);
            } catch (error) {
                results.push({ error: `Failed to geocode: ${address}` });
            }
            // Delay to respect API rate limits
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        return results;
    }
}

module.exports = Geocoder;