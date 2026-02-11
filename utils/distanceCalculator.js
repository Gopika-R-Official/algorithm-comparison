class DistanceCalculator {
    static haversineDistance(coord1, coord2) {
        const R = 6371; // Earth's radius in km
        const dLat = this.toRad(coord2.lat - coord1.lat);
        const dLon = this.toRad(coord2.lng - coord1.lng);
        
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(this.toRad(coord1.lat)) * Math.cos(this.toRad(coord2.lat)) *
                Math.sin(dLon/2) * Math.sin(dLon/2);
        
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c;
    }

    static toRad(degrees) {
        return degrees * (Math.PI/180);
    }

    static calculateTotalDistance(route, coordinates) {
        let totalDistance = 0;
        for (let i = 0; i < route.length - 1; i++) {
            const from = coordinates[route[i]];
            const to = coordinates[route[i + 1]];
            totalDistance += this.haversineDistance(from, to);
        }
        return totalDistance;
    }
}

module.exports = DistanceCalculator;