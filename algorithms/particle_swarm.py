import numpy as np
import random

def calculate_route_distance(route, distance_matrix):
    """Calculate total distance for a route"""
    total = 0
    n = len(route)
    for i in range(n - 1):
        total += distance_matrix[route[i]][route[i + 1]]
    total += distance_matrix[route[-1]][route[0]]
    return total

def particle_swarm_optimization(points, distance_matrix, num_particles=20, max_iter=100):
    """Particle Swarm Optimization algorithm for TSP"""
    n = len(points)
    
    # Initialize particles
    particles = []
    personal_best = []
    personal_best_distance = []
    
    for _ in range(num_particles):
        route = list(range(n))
        random.shuffle(route[1:])  # Keep hub at position 0
        particles.append(route)
        
        distance = calculate_route_distance(route, distance_matrix)
        personal_best.append(route.copy())
        personal_best_distance.append(distance)
    
    # Find global best
    global_best_idx = np.argmin(personal_best_distance)
    global_best = personal_best[global_best_idx].copy()
    global_best_distance = personal_best_distance[global_best_idx]
    
    # PSO parameters
    w = 0.7  # inertia
    c1 = 1.4  # cognitive parameter
    c2 = 1.4  # social parameter
    
    for iteration in range(max_iter):
        for i in range(num_particles):
            current_route = particles[i]
            new_route = current_route.copy()
            
            # Apply cognitive influence
            if random.random() < c1:
                # Try to move toward personal best
                for _ in range(3):
                    idx1, idx2 = random.sample(range(1, n), 2)
                    if (personal_best[i].index(new_route[idx1]) < 
                        personal_best[i].index(new_route[idx2])):
                        new_route[idx1], new_route[idx2] = new_route[idx2], new_route[idx1]
            
            # Apply social influence
            if random.random() < c2:
                # Try to move toward global best
                for _ in range(3):
                    idx1, idx2 = random.sample(range(1, n), 2)
                    if (global_best.index(new_route[idx1]) < 
                        global_best.index(new_route[idx2])):
                        new_route[idx1], new_route[idx2] = new_route[idx2], new_route[idx1]
            
            # Calculate new distance
            new_distance = calculate_route_distance(new_route, distance_matrix)
            
            # Update if better
            if new_distance < personal_best_distance[i]:
                personal_best[i] = new_route.copy()
                personal_best_distance[i] = new_distance
                
                if new_distance < global_best_distance:
                    global_best = new_route.copy()
                    global_best_distance = new_distance
            
            particles[i] = new_route
    
    return global_best, global_best_distance