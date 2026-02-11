const DistanceCalculator = require('./distanceCalculator');

class RouteOptimizer {
    constructor(coordinates) {
        this.coordinates = coordinates;
        this.numLocations = coordinates.length;
        this.distanceMatrix = this.calculateDistanceMatrix();
    }

    calculateDistanceMatrix() {
        const matrix = [];
        for (let i = 0; i < this.numLocations; i++) {
            matrix[i] = [];
            for (let j = 0; j < this.numLocations; j++) {
                if (i === j) {
                    matrix[i][j] = 0;
                } else {
                    matrix[i][j] = DistanceCalculator.haversineDistance(
                        this.coordinates[i],
                        this.coordinates[j]
                    );
                }
            }
        }
        return matrix;
    }

    // Ant Colony Optimization
    aco(iterations = 100, ants = 10, evaporation = 0.5, alpha = 1, beta = 2) {
        let pheromone = Array(this.numLocations).fill().map(() => 
            Array(this.numLocations).fill(1)
        );
        
        let bestRoute = null;
        let bestDistance = Infinity;

        for (let iter = 0; iter < iterations; iter++) {
            const antRoutes = [];
            
            for (let ant = 0; ant < ants; ant++) {
                let route = [0]; // Start from depot (index 0)
                let visited = new Set([0]);
                
                while (visited.size < this.numLocations) {
                    const current = route[route.length - 1];
                    let probabilities = [];
                    let total = 0;
                    
                    for (let next = 0; next < this.numLocations; next++) {
                        if (!visited.has(next)) {
                            const prob = Math.pow(pheromone[current][next], alpha) * 
                                       Math.pow(1 / this.distanceMatrix[current][next], beta);
                            probabilities.push({ next, prob });
                            total += prob;
                        }
                    }
                    
                    probabilities = probabilities.map(p => ({
                        ...p,
                        prob: p.prob / total
                    }));
                    
                    probabilities.sort((a, b) => b.prob - a.prob);
                    const selected = probabilities[0]?.next || 
                        Array.from({length: this.numLocations}, (_, i) => i)
                            .find(i => !visited.has(i));
                    
                    route.push(selected);
                    visited.add(selected);
                }
                
                route.push(0); // Return to depot
                const distance = DistanceCalculator.calculateTotalDistance(route, this.coordinates);
                antRoutes.push({ route, distance });
                
                if (distance < bestDistance) {
                    bestDistance = distance;
                    bestRoute = route;
                }
            }
            
            // Update pheromones
            for (let i = 0; i < this.numLocations; i++) {
                for (let j = 0; j < this.numLocations; j++) {
                    pheromone[i][j] *= (1 - evaporation);
                }
            }
            
            antRoutes.forEach(({ route, distance }) => {
                const pheromoneDeposit = 1 / distance;
                for (let i = 0; i < route.length - 1; i++) {
                    pheromone[route[i]][route[i+1]] += pheromoneDeposit;
                    pheromone[route[i+1]][route[i]] += pheromoneDeposit;
                }
            });
        }
        
        return {
            route: bestRoute,
            distance: bestDistance,
            time: this.calculateTime(bestDistance)
        };
    }

    // Particle Swarm Optimization
    pso(iterations = 100, particles = 20) {
        let globalBestRoute = null;
        let globalBestDistance = Infinity;
        const particlesData = [];
        
        // Initialize particles
        for (let i = 0; i < particles; i++) {
            let route = Array.from({length: this.numLocations - 1}, (_, i) => i + 1);
            this.shuffleArray(route);
            route = [0, ...route, 0];
            
            const distance = DistanceCalculator.calculateTotalDistance(route, this.coordinates);
            particlesData.push({
                route,
                distance,
                bestRoute: [...route],
                bestDistance: distance,
                velocity: Array(this.numLocations - 1).fill().map(() => Math.random() * 2 - 1)
            });
            
            if (distance < globalBestDistance) {
                globalBestDistance = distance;
                globalBestRoute = [...route];
            }
        }
        
        // PSO iterations
        for (let iter = 0; iter < iterations; iter++) {
            const w = 0.7 - (0.5 * iter / iterations); // Inertia weight
            const c1 = 1.5; // Cognitive coefficient
            const c2 = 1.5; // Social coefficient
            
            particlesData.forEach(particle => {
                // Update velocity and position
                for (let i = 1; i < this.numLocations; i++) {
                    const r1 = Math.random();
                    const r2 = Math.random();
                    
                    particle.velocity[i-1] = w * particle.velocity[i-1] +
                        c1 * r1 * (particle.bestRoute[i] - particle.route[i]) +
                        c2 * r2 * (globalBestRoute[i] - particle.route[i]);
                    
                    // Apply velocity
                    particle.route[i] = Math.max(1, Math.min(this.numLocations - 1, 
                        Math.round(particle.route[i] + particle.velocity[i-1])));
                }
                
                // Ensure all locations are visited
                const visited = new Set(particle.route.slice(1, -1));
                if (visited.size < this.numLocations - 1) {
                    // Repair solution
                    const missing = Array.from({length: this.numLocations - 1}, (_, i) => i + 1)
                        .filter(x => !visited.has(x));
                    this.shuffleArray(missing);
                    
                    let insertIndex = 1;
                    missing.forEach(location => {
                        particle.route[insertIndex] = location;
                        insertIndex++;
                    });
                }
                
                // Calculate new distance
                const newDistance = DistanceCalculator.calculateTotalDistance(particle.route, this.coordinates);
                
                // Update personal best
                if (newDistance < particle.bestDistance) {
                    particle.bestDistance = newDistance;
                    particle.bestRoute = [...particle.route];
                }
                
                // Update global best
                if (newDistance < globalBestDistance) {
                    globalBestDistance = newDistance;
                    globalBestRoute = [...particle.route];
                }
            });
        }
        
        return {
            route: globalBestRoute,
            distance: globalBestDistance,
            time: this.calculateTime(globalBestDistance)
        };
    }

    // Genetic Algorithm
    ga(iterations = 100, populationSize = 50, mutationRate = 0.1) {
        let population = [];
        
        // Initialize population
        for (let i = 0; i < populationSize; i++) {
            let individual = Array.from({length: this.numLocations - 1}, (_, i) => i + 1);
            this.shuffleArray(individual);
            individual = [0, ...individual, 0];
            population.push(individual);
        }
        
        let bestRoute = null;
        let bestDistance = Infinity;
        
        for (let gen = 0; gen < iterations; gen++) {
            // Evaluate fitness
            const fitness = population.map(route => {
                const distance = DistanceCalculator.calculateTotalDistance(route, this.coordinates);
                return { route, distance, fitness: 1 / distance };
            });
            
            // Find best
            fitness.sort((a, b) => a.distance - b.distance);
            if (fitness[0].distance < bestDistance) {
                bestDistance = fitness[0].distance;
                bestRoute = [...fitness[0].route];
            }
            
            // Create new generation
            const newPopulation = [fitness[0].route]; // Elitism
            
            while (newPopulation.length < populationSize) {
                // Tournament selection
                const parent1 = this.tournamentSelect(fitness, 3);
                const parent2 = this.tournamentSelect(fitness, 3);
                
                // Crossover
                let child = this.orderCrossover(parent1, parent2);
                
                // Mutation
                if (Math.random() < mutationRate) {
                    child = this.swapMutation(child);
                }
                
                newPopulation.push(child);
            }
            
            population = newPopulation;
        }
        
        return {
            route: bestRoute,
            distance: bestDistance,
            time: this.calculateTime(bestDistance)
        };
    }

    // Simulated Annealing
    sa(initialTemp = 1000, coolingRate = 0.995, iterations = 1000) {
        let currentRoute = Array.from({length: this.numLocations - 1}, (_, i) => i + 1);
        this.shuffleArray(currentRoute);
        currentRoute = [0, ...currentRoute, 0];
        
        let currentDistance = DistanceCalculator.calculateTotalDistance(currentRoute, this.coordinates);
        let bestRoute = [...currentRoute];
        let bestDistance = currentDistance;
        
        let temperature = initialTemp;
        
        for (let i = 0; i < iterations; i++) {
            // Generate neighbor
            const newRoute = this.getNeighbor([...currentRoute]);
            const newDistance = DistanceCalculator.calculateTotalDistance(newRoute, this.coordinates);
            
            // Acceptance probability
            const delta = newDistance - currentDistance;
            const acceptanceProbability = delta < 0 ? 1 : Math.exp(-delta / temperature);
            
            if (Math.random() < acceptanceProbability) {
                currentRoute = newRoute;
                currentDistance = newDistance;
                
                if (newDistance < bestDistance) {
                    bestRoute = [...newRoute];
                    bestDistance = newDistance;
                }
            }
            
            // Cool down
            temperature *= coolingRate;
        }
        
        return {
            route: bestRoute,
            distance: bestDistance,
            time: this.calculateTime(bestDistance)
        };
    }

    // Helper methods
    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    tournamentSelect(fitness, tournamentSize) {
        const tournament = [];
        for (let i = 0; i < tournamentSize; i++) {
            tournament.push(fitness[Math.floor(Math.random() * fitness.length)]);
        }
        tournament.sort((a, b) => b.fitness - a.fitness);
        return [...tournament[0].route];
    }

    orderCrossover(parent1, parent2) {
        const size = parent1.length;
        const start = Math.floor(Math.random() * (size - 2)) + 1;
        const end = Math.floor(Math.random() * (size - start - 1)) + start + 1;
        
        const child = new Array(size).fill(-1);
        child[0] = 0;
        child[size - 1] = 0;
        
        // Copy segment from parent1
        for (let i = start; i < end; i++) {
            child[i] = parent1[i];
        }
        
        // Fill remaining from parent2
        let parentIndex = 1;
        for (let i = 1; i < size - 1; i++) {
            if (child[i] === -1) {
                while (child.includes(parent2[parentIndex])) {
                    parentIndex++;
                }
                child[i] = parent2[parentIndex];
            }
        }
        
        return child;
    }

    swapMutation(route) {
        const newRoute = [...route];
        const i = Math.floor(Math.random() * (this.numLocations - 2)) + 1;
        const j = Math.floor(Math.random() * (this.numLocations - 2)) + 1;
        [newRoute[i], newRoute[j]] = [newRoute[j], newRoute[i]];
        return newRoute;
    }

    getNeighbor(route) {
        const newRoute = [...route];
        const i = Math.floor(Math.random() * (this.numLocations - 2)) + 1;
        const j = Math.floor(Math.random() * (this.numLocations - 2)) + 1;
        
        if (Math.random() < 0.5) {
            // Swap
            [newRoute[i], newRoute[j]] = [newRoute[j], newRoute[i]];
        } else {
            // Reverse segment
            const start = Math.min(i, j);
            const end = Math.max(i, j);
            const segment = newRoute.slice(start, end + 1).reverse();
            for (let k = start; k <= end; k++) {
                newRoute[k] = segment[k - start];
            }
        }
        
        return newRoute;
    }

    calculateTime(distance) {
        const speed = 60; // km/h
        return distance / speed;
    }
}

module.exports = RouteOptimizer;