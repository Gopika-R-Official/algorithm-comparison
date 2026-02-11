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

def genetic_algorithm(points, distance_matrix, population_size=50, generations=100, 
                     mutation_rate=0.1, elite_size=5):
    """Genetic Algorithm for TSP"""
    n = len(points)
    
    def create_individual():
        individual = list(range(n))
        random.shuffle(individual[1:])  # Keep hub at position 0
        return individual
    
    def crossover(parent1, parent2):
        # Order crossover (OX)
        child = [0] * n
        
        # Select random segment (excluding hub)
        start, end = sorted(random.sample(range(1, n), 2))
        
        # Copy segment from parent1 to child
        child[start:end] = parent1[start:end]
        
        # Fill remaining positions with parent2's genes
        pointer = 1
        for gene in parent2[1:]:
            if gene not in child:
                while pointer < n and child[pointer] != 0:
                    pointer += 1
                if pointer < n:
                    child[pointer] = gene
                    pointer += 1
        
        return child
    
    def mutate(individual):
        if random.random() < mutation_rate and n > 2:
            i, j = random.sample(range(1, n), 2)
            individual[i], individual[j] = individual[j], individual[i]
        return individual
    
    # Initialize population
    population = [create_individual() for _ in range(population_size)]
    
    for generation in range(generations):
        # Calculate fitness
        fitness = []
        for individual in population:
            distance = calculate_route_distance(individual, distance_matrix)
            fitness.append(1.0 / (distance + 1))
        
        # Select parents (tournament selection)
        parents = []
        for _ in range(population_size):
            tournament = random.sample(list(zip(population, fitness)), 3)
            parents.append(max(tournament, key=lambda x: x[1])[0])
        
        # Create next generation
        next_generation = []
        
        # Keep elites
        elite_indices = sorted(range(len(fitness)), key=lambda i: fitness[i], reverse=True)[:elite_size]
        for idx in elite_indices:
            next_generation.append(population[idx])
        
        # Create offspring
        while len(next_generation) < population_size:
            parent1, parent2 = random.sample(parents, 2)
            child = crossover(parent1, parent2)
            child = mutate(child)
            next_generation.append(child)
        
        population = next_generation
    
    # Find best individual
    best_individual = min(population, key=lambda x: calculate_route_distance(x, distance_matrix))
    best_distance = calculate_route_distance(best_individual, distance_matrix)
    
    return best_individual, best_distance