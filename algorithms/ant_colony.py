import numpy as np
import random

def ant_colony_optimization(points, distance_matrix, num_ants=10, iterations=50, 
                           alpha=1.0, beta=2.0, evaporation=0.5, Q=100):
    """Ant Colony Optimization algorithm for TSP"""
    n = len(points)
    
    # Initialize pheromone matrix
    pheromone = np.ones((n, n))
    
    # Initialize heuristic matrix (inverse of distance)
    heuristic = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            if i != j and distance_matrix[i][j] > 0:
                heuristic[i][j] = 1.0 / distance_matrix[i][j]
            else:
                heuristic[i][j] = 1.0
    
    best_route = None
    best_distance = float('inf')
    
    for iteration in range(iterations):
        ant_routes = []
        ant_distances = []
        
        for ant in range(num_ants):
            visited = [False] * n
            route = [0]  # Start from hub
            visited[0] = True
            current = 0
            
            while len(route) < n:
                # Calculate probabilities for next move
                probabilities = []
                total_prob = 0
                
                for next_node in range(n):
                    if not visited[next_node]:
                        tau = pheromone[current][next_node] ** alpha
                        eta = heuristic[current][next_node] ** beta
                        prob = tau * eta
                        probabilities.append((next_node, prob))
                        total_prob += prob
                
                if total_prob > 0:
                    # Roulette wheel selection
                    r = random.random() * total_prob
                    cumulative = 0
                    for node, prob in probabilities:
                        cumulative += prob
                        if r <= cumulative:
                            route.append(node)
                            visited[node] = True
                            current = node
                            break
                else:
                    # If all probabilities are zero, pick any unvisited
                    unvisited = [i for i in range(n) if not visited[i]]
                    if unvisited:
                        next_node = random.choice(unvisited)
                        route.append(next_node)
                        visited[next_node] = True
                        current = next_node
            
            # Calculate route distance
            distance = 0
            for i in range(n - 1):
                distance += distance_matrix[route[i]][route[i + 1]]
            distance += distance_matrix[route[-1]][route[0]]  # Return to hub
            
            ant_routes.append(route)
            ant_distances.append(distance)
            
            if distance < best_distance:
                best_distance = distance
                best_route = route.copy()
        
        # Update pheromones
        pheromone *= evaporation
        
        # Add pheromones based on ant performance
        for ant_idx in range(num_ants):
            route = ant_routes[ant_idx]
            distance = ant_distances[ant_idx]
            pheromone_deposit = Q / distance
            
            for i in range(n - 1):
                pheromone[route[i]][route[i + 1]] += pheromone_deposit
                pheromone[route[i + 1]][route[i]] += pheromone_deposit
            
            # Return to hub
            pheromone[route[-1]][route[0]] += pheromone_deposit
            pheromone[route[0]][route[-1]] += pheromone_deposit
    
    return best_route, best_distance