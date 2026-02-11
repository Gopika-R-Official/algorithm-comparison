import numpy as np
import random
import math

def calculate_total_distance(route, distance_matrix):
    """Calculate total distance for a route"""
    total = 0
    n = len(route)
    for i in range(n - 1):
        total += distance_matrix[route[i]][route[i + 1]]
    total += distance_matrix[route[-1]][route[0]]  # Return to hub
    return total

def simulated_annealing(points, distance_matrix, initial_temp=1000, cooling_rate=0.995, min_temp=1):
    """Simulated Annealing algorithm for TSP"""
    n = len(points)
    
    # Start with hub at index 0
    current_route = list(range(n))
    current_distance = calculate_total_distance(current_route, distance_matrix)
    
    best_route = current_route.copy()
    best_distance = current_distance
    
    temperature = initial_temp
    
    while temperature > min_temp:
        # Create new neighbor route
        new_route = current_route.copy()
        
        # Apply mutation (avoiding hub at index 0)
        if n > 2:
            i, j = random.sample(range(1, n), 2)
            new_route[i], new_route[j] = new_route[j], new_route[i]
        
        new_distance = calculate_total_distance(new_route, distance_matrix)
        
        # Calculate acceptance probability
        if new_distance < current_distance:
            current_route = new_route
            current_distance = new_distance
            
            if new_distance < best_distance:
                best_route = new_route.copy()
                best_distance = new_distance
        else:
            acceptance_probability = math.exp((current_distance - new_distance) / temperature)
            if random.random() < acceptance_probability:
                current_route = new_route
                current_distance = new_distance
        
        # Cool down
        temperature *= cooling_rate
    
    return best_route, best_distance