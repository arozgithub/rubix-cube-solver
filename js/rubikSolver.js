// Rubik's Cube Solver Algorithm
// Uses cubejs (Kociemba two-phase algorithm) wrapper

class RubikSolver {
    constructor() {
        this.solution = [];
    }

    solve(cubeState) {
        // Reset solution
        this.solution = [];

        // Validate basic structure
        if (!cubeState || typeof cubeState !== 'object') {
            throw new Error('Invalid cube state object');
        }

        // Convert our cube state to cubejs string in URFDLB order
        // This maps colors W/Y/R/O/G/B to U/D/R/L/F/B notation for cubejs
        const cubeString = this.toCubeJsString(cubeState);
        
        console.log('CubeJS Input String:', cubeString);

        if (typeof Cube === 'undefined') {
             throw new Error('Cube.js library not loaded. Check index.html includes.');
        }

        // Ensure solver is initialized
        // Cube.initSolver() builds the pruning tables - mostly idempotent
        if (typeof Cube.initSolver === 'function') {
            if (!window._cubeSolverInitialized) {
                console.log('Initializing Cube.js solver tables...');
                Cube.initSolver();
                window._cubeSolverInitialized = true;
            }
        }

        try {
            // Create a Cube object from string and solve
            const cube = Cube.fromString(cubeString);
            
            // solve() returns a string like "U R F D L B..."
            const movesString = cube.solve();
            
            this.solution = movesString.trim().split(/\s+/).filter(Boolean);
            return this.solution;
        } catch (err) {
            console.error('CubeJS solve failed:', err);
            // Re-throw with clear message so the UI shows the real error
            throw new Error(`Solving failed: ${err.message || 'Invalid state'}`);
        }
    }

    // Convert our cube state to cubejs string in URFDLB order
    toCubeJsString(cubeState) {
        const order = ['U', 'R', 'F', 'D', 'L', 'B'];
        // Map W/Y/R/O/G/B (detected colors) to U/D/R/L/F/B relative faces
        // This assumes standard Western color scheme for the "names" of faces
        const colorMap = { W: 'U', Y: 'D', R: 'R', O: 'L', G: 'F', B: 'B' };
        
        let res = '';
        order.forEach(face => {
            const stickers = cubeState[face];
            if (!stickers || stickers.length !== 9) {
                throw new Error(`Face ${face} has invalid sticker count`);
            }
            stickers.forEach(c => {
                const mapped = colorMap[c];
                if (!mapped) throw new Error(`Unknown color code: ${c}`);
                res += mapped;
            });
        });
        return res;
    }

    // Get move description for user UI
    getMoveDescription(move) {
        const descriptions = {
            'R': 'Right face clockwise',
            "R'": 'Right face counter-clockwise',
            'R2': 'Right face 180°',
            'L': 'Left face clockwise',
            "L'": 'Left face counter-clockwise',
            'L2': 'Left face 180°',
            'U': 'Top face clockwise',
            "U'": 'Top face counter-clockwise',
            'U2': 'Top face 180°',
            'D': 'Bottom face clockwise',
            "D'": 'Bottom face counter-clockwise',
            'D2': 'Bottom face 180°',
            'F': 'Front face clockwise',
            "F'": 'Front face counter-clockwise',
            'F2': 'Front face 180°',
            'B': 'Back face clockwise',
            "B'": 'Back face counter-clockwise',
            'B2': 'Back face 180°'
        };

        return descriptions[move] || move;
    }
}

// Export
window.RubikSolver = RubikSolver;
// Alias KociembaSolver to RubikSolver for backward compatibility with app.js
window.KociembaSolver = RubikSolver;
