#!/usr/bin/env python3
"""
Test script to verify algorithms are working properly
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'algorithms'))

# Test imports
try:
    from algorithms import simulated_annealing
    from algorithms import particle_swarm_optimization
    from algorithms import ant_colony_optimization
    from algorithms import genetic_algorithm
    
    print("✅ All algorithm imports successful!")
    
    # Create a simple test case
    points = [
        (12.9716, 77.5946),  # Hub
        (12.950, 77.580),    # Customer A
        (12.960, 77.600),    # Customer B
        (12.970, 77.580)     # Customer C
    ]
    
    # Create a simple distance matrix (Euclidean approximation)
    import numpy as np
    n = len(points)
    distance_matrix = np.zeros((n, n))
    for i in range(n):
        for j in range(n):
            if i != j:
                # Simple distance calculation for testing
                lat1, lon1 = points[i]
                lat2, lon2 = points[j]
                distance_matrix[i][j] = ((lat2-lat1)**2 + (lon2-lon1)**2)**0.5 * 111
    
    print(f"\n🔧 Testing with {n} points...")
    
    # Test each algorithm
    print("\n1. Testing Simulated Annealing...")
    sa_route, sa_distance = simulated_annealing(points, distance_matrix)
    print(f"   Route: {sa_route}, Distance: {sa_distance:.2f}")
    
    print("\n2. Testing Particle Swarm Optimization...")
    pso_route, pso_distance = particle_swarm_optimization(points, distance_matrix)
    print(f"   Route: {pso_route}, Distance: {pso_distance:.2f}")
    
    print("\n3. Testing Ant Colony Optimization...")
    aco_route, aco_distance = ant_colony_optimization(points, distance_matrix)
    print(f"   Route: {aco_route}, Distance: {aco_distance:.2f}")
    
    print("\n4. Testing Genetic Algorithm...")
    ga_route, ga_distance = genetic_algorithm(points, distance_matrix)
    print(f"   Route: {ga_route}, Distance: {ga_distance:.2f}")
    
    print("\n🎉 All algorithms tested successfully!")
    
except ImportError as e:
    print(f"❌ Import error: {e}")
    print("\n📁 Current directory:", os.getcwd())
    print("📁 Files in algorithms directory:")
    for f in os.listdir('algorithms'):
        print(f"  - {f}")
except Exception as e:
    print(f"❌ Error during testing: {e}")
    import traceback
    traceback.print_exc()