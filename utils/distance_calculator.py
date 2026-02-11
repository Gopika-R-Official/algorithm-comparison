import numpy as np
from geopy.distance import geodesic

class DistanceCalculator:
    @staticmethod
    def haversine_distance(lat1, lon1, lat2, lon2):
        """Calculate haversine distance between two points"""
        R = 6371  # Earth's radius in km
        
        lat1, lon1, lat2, lon2 = map(np.radians, [lat1, lon1, lat2, lon2])
        
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        
        a = np.sin(dlat/2)**2 + np.cos(lat1) * np.cos(lat2) * np.sin(dlon/2)**2
        c = 2 * np.arctan2(np.sqrt(a), np.sqrt(1-a))
        
        return R * c
    
    @staticmethod
    def geodesic_distance(lat1, lon1, lat2, lon2):
        """Calculate geodesic distance using geopy"""
        return geodesic((lat1, lon1), (lat2, lon2)).kilometers
    
    @staticmethod
    def create_distance_matrix(points, method='geodesic'):
        """Create distance matrix from list of (lat, lng) points"""
        n = len(points)
        distance_matrix = np.zeros((n, n))
        
        for i in range(n):
            for j in range(n):
                if i != j:
                    lat1, lon1 = points[i]
                    lat2, lon2 = points[j]
                    
                    if method == 'geodesic':
                        distance_matrix[i][j] = DistanceCalculator.geodesic_distance(lat1, lon1, lat2, lon2)
                    else:
                        distance_matrix[i][j] = DistanceCalculator.haversine_distance(lat1, lon1, lat2, lon2)
        
        return distance_matrix