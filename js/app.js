// Main application controller

class RubikCubeApp {
    constructor() {
        this.scanner = null;
        this.cube3D = null;
        this.solutionCube = null;
        this.solver = null;
        this.animator = null;
        this.cubeState = null;

        this.init();
    }

    async init() {
        // Wait for both OpenCV and Three.js to load
        await this.waitForLibraries();
        this.initializeApp();
    }

    async waitForLibraries() {
        // Wait for Three.js
        while (typeof THREE === 'undefined') {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        console.log('Three.js loaded');

        // OpenCV is optional for manual coloring mode
        console.log('Waiting for OpenCV.js (optional)...');
        let attempts = 0;
        while (!window.CubeUtils.isCvReady() && attempts < 100) {
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
        }
        
        if (window.CubeUtils.isCvReady()) {
            console.log('OpenCV.js loaded');
        } else {
            console.log('OpenCV.js not loaded - camera scanning disabled, manual coloring available');
        }
    }

    initializeApp() {
        console.log('Initializing Rubik\'s Cube Solver...');

        // Initialize components
        this.scanner = new CubeScanner();
        this.cube3D = new Cube3D('cube-container');
        this.solver = new KociembaSolver();
        this.manualColoringActive = false;

        // Initialize cube with default solved state for manual coloring
        this.initializeDefaultCube();

        // Set up event listeners
        this.setupEventListeners();

        // Clear any existing messages and show ready state
        window.CubeUtils.hideStatus();
        window.CubeUtils.hideError();
        
        setTimeout(() => {
            window.CubeUtils.showStatus('Ready! Use "Manual Coloring" button to paint your cube, or scan it with camera/images.', 'success');
            setTimeout(() => window.CubeUtils.hideStatus(), 5000);
        }, 500);
    }

    initializeDefaultCube() {
        // Create a scrambled cube state by default
        const scrambledState = this.generateScrambledCube();
        this.cubeState = scrambledState;
        this.cube3D.updateColors(scrambledState);
    }

    getSolvedState() {
        return {
            U: ['W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W'],
            R: ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R'],
            F: ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G'],
            D: ['Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y'],
            L: ['O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O'],
            B: ['B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B']
        };
    }

    isStateComplete(state) {
        const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
        const validColors = window.CubeUtils?.CUBE_COLORS || {};
        for (const face of faces) {
            if (!state[face] || state[face].length !== 9) return false;
            for (const color of state[face]) {
                if (!validColors[color]) return false;
            }
        }
        return true;
    }

    generateScrambledCube() {
        // Start from solved state and apply random moves
        // This guarantees the cube is solvable!
        const state = this.getSolvedState();
        
        // Generate random scramble moves
        const faces = ['U', 'D', 'R', 'L', 'F', 'B'];
        const modifiers = ['', "'", '2'];
        const scrambleMoves = [];
        let lastFace = '';
        
        // Generate 20-25 random moves
        const moveCount = 20 + Math.floor(Math.random() * 6);
        for (let i = 0; i < moveCount; i++) {
            let face;
            do {
                face = faces[Math.floor(Math.random() * faces.length)];
            } while (face === lastFace);
            lastFace = face;
            
            const modifier = modifiers[Math.floor(Math.random() * modifiers.length)];
            scrambleMoves.push(face + modifier);
        }
        
        // Apply moves to state
        let nextState = state;
        scrambleMoves.forEach(move => {
            nextState = this.applyMoveToState(nextState, move);
        });
        
        // Validate scramble state
        if (!this.isStateComplete(nextState)) {
            console.warn('Scramble state invalid, falling back to solved state');
            this.lastScrambleMoves = [];
            return this.getSolvedState();
        }

        // Store scramble moves so we can solve by reversing them
        this.lastScrambleMoves = scrambleMoves;
        
        return nextState;
    }

    // Apply a single move to a cube state using coordinate-based rotation
    applyMoveToState(state, move) {
        const face = move[0];
        const times = move.includes('2') ? 2 : 1;
        const clockwise = !move.includes("'");

        let nextState = state;
        for (let i = 0; i < times; i++) {
            nextState = this.rotateLayer(nextState, face, clockwise);
        }

        return nextState;
    }

    rotateLayer(state, face, clockwise) {
        const stickers = this.stateToStickers(state);
        const { axis, layerValue, dir } = this.getRotationInfo(face, clockwise);

        stickers.forEach(sticker => {
            if ((axis === 'x' && sticker.pos.x === layerValue) ||
                (axis === 'y' && sticker.pos.y === layerValue) ||
                (axis === 'z' && sticker.pos.z === layerValue)) {
                sticker.pos = this.rotateVector(sticker.pos, axis, dir);
                sticker.normal = this.rotateVector(sticker.normal, axis, dir);
            }
        });

        return this.stickersToState(stickers);
    }

    getRotationInfo(face, clockwise) {
        const axisMap = { R: 'x', L: 'x', U: 'y', D: 'y', F: 'z', B: 'z' };
        const layerMap = { R: 1, L: -1, U: 1, D: -1, F: 1, B: -1 };
        const clockwiseDir = { R: -1, U: -1, F: -1, L: 1, D: 1, B: 1 };
        const dir = clockwise ? clockwiseDir[face] : -clockwiseDir[face];

        return { axis: axisMap[face], layerValue: layerMap[face], dir };
    }

    rotateVector(vec, axis, dir) {
        const { x, y, z } = vec;
        if (axis === 'x') {
            return dir === 1 ? { x, y: -z, z: y } : { x, y: z, z: -y };
        }
        if (axis === 'y') {
            return dir === 1 ? { x: z, y, z: -x } : { x: -z, y, z: x };
        }
        return dir === 1 ? { x: -y, y: x, z } : { x: y, y: -x, z };
    }

    stateToStickers(state) {
        const faceData = this.getFaceData();
        const stickers = [];

        faceData.forEach(({ face, normal, positions }) => {
            positions.forEach((pos, index) => {
                stickers.push({
                    pos: { x: pos.x, y: pos.y, z: pos.z },
                    normal: { ...normal },
                    color: state[face][index]
                });
            });
        });

        return stickers;
    }

    stickersToState(stickers) {
        const faceMaps = this.getFaceIndexMaps();
        const newState = { U: Array(9), R: Array(9), F: Array(9), D: Array(9), L: Array(9), B: Array(9) };

        stickers.forEach(sticker => {
            const face = this.normalToFace(sticker.normal);
            const key = this.posKey(sticker.pos);
            const index = faceMaps[face][key];
            newState[face][index] = sticker.color;
        });

        return newState;
    }

    normalToFace(normal) {
        if (normal.x === 1) return 'R';
        if (normal.x === -1) return 'L';
        if (normal.y === 1) return 'U';
        if (normal.y === -1) return 'D';
        if (normal.z === 1) return 'F';
        return 'B';
    }

    posKey(pos) {
        return `${pos.x},${pos.y},${pos.z}`;
    }

    getFaceData() {
        if (this.faceDataCache) {
            return this.faceDataCache;
        }

        const rawPositions = {
            U: [
                [0,2,0], [1,2,0], [2,2,0],
                [0,2,1], [1,2,1], [2,2,1],
                [0,2,2], [1,2,2], [2,2,2]
            ],
            D: [
                [0,0,2], [1,0,2], [2,0,2],
                [0,0,1], [1,0,1], [2,0,1],
                [0,0,0], [1,0,0], [2,0,0]
            ],
            R: [
                [2,2,2], [2,2,1], [2,2,0],
                [2,1,2], [2,1,1], [2,1,0],
                [2,0,2], [2,0,1], [2,0,0]
            ],
            L: [
                [0,2,0], [0,2,1], [0,2,2],
                [0,1,0], [0,1,1], [0,1,2],
                [0,0,0], [0,0,1], [0,0,2]
            ],
            F: [
                [0,2,2], [1,2,2], [2,2,2],
                [0,1,2], [1,1,2], [2,1,2],
                [0,0,2], [1,0,2], [2,0,2]
            ],
            B: [
                [2,2,0], [1,2,0], [0,2,0],
                [2,1,0], [1,1,0], [0,1,0],
                [2,0,0], [1,0,0], [0,0,0]
            ]
        };

        const faceNormals = {
            U: { x: 0, y: 1, z: 0 },
            D: { x: 0, y: -1, z: 0 },
            R: { x: 1, y: 0, z: 0 },
            L: { x: -1, y: 0, z: 0 },
            F: { x: 0, y: 0, z: 1 },
            B: { x: 0, y: 0, z: -1 }
        };

        this.faceDataCache = Object.keys(rawPositions).map(face => ({
            face,
            normal: faceNormals[face],
            positions: rawPositions[face].map(p => ({ x: p[0] - 1, y: p[1] - 1, z: p[2] - 1 }))
        }));

        return this.faceDataCache;
    }

    getFaceIndexMaps() {
        if (this.faceIndexMapCache) {
            return this.faceIndexMapCache;
        }

        const maps = { U: {}, R: {}, F: {}, D: {}, L: {}, B: {} };
        this.getFaceData().forEach(({ face, positions }) => {
            positions.forEach((pos, index) => {
                maps[face][this.posKey(pos)] = index;
            });
        });

        this.faceIndexMapCache = maps;
        return maps;
    }

    // Get inverse of a move
    getInverseMove(move) {
        if (move.includes("'")) return move.replace("'", '');
        if (move.includes('2')) return move;
        return move + "'";
    }

    // Get solution by reversing scramble moves
    getSolutionFromScramble() {
        if (!this.lastScrambleMoves || this.lastScrambleMoves.length === 0) {
            return null;
        }
        // Reverse the order and invert each move
        return this.lastScrambleMoves.slice().reverse().map(move => this.getInverseMove(move));
    }

    setupEventListeners() {
        // Cube scanned event
        document.addEventListener('cube-scanned', (event) => {
            this.handleCubeScanned(event.detail.cubeState);
        });

        // Auto-rotate toggle
        document.getElementById('auto-rotate').addEventListener('change', (e) => {
            this.cube3D.setAutoRotate(e.target.checked);
        });

        // Reset view button
        document.getElementById('reset-view-btn').addEventListener('click', () => {
            this.cube3D.resetView();
        });

        // Shuffle button
        document.getElementById('shuffle-btn').addEventListener('click', () => {
            this.shuffleCube();
        });

        // Templates button
        document.getElementById('templates-btn').addEventListener('click', () => {
            document.getElementById('templates-list').classList.toggle('hidden');
        });

        // Close templates
        document.getElementById('close-templates-btn').addEventListener('click', () => {
            document.getElementById('templates-list').classList.add('hidden');
        });

        // Manual coloring button
        document.getElementById('manual-color-btn').addEventListener('click', () => {
            this.toggleManualColoring();
        });

        // Color picker buttons
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const color = btn.getAttribute('data-color');
                this.cube3D.setSelectedColor(color);
            });
        });

        // Solve manual cube button
        document.getElementById('solve-manual-btn').addEventListener('click', () => {
            this.solveManualCube();
        });

        // Save cube button
        document.getElementById('save-cube-btn').addEventListener('click', () => {
            this.saveCubeState();
        });

        // Load cube button
        document.getElementById('load-cube-btn').addEventListener('click', () => {
            this.showSavedCubes();
        });

        // Close saved cubes list
        document.getElementById('close-saved-btn').addEventListener('click', () => {
            document.getElementById('saved-cubes-list').classList.add('hidden');
        });

        // New scan button
        document.getElementById('new-scan-btn').addEventListener('click', () => {
            this.startNewScan();
        });

        // Close error modal
        document.getElementById('close-error-btn').addEventListener('click', () => {
            window.CubeUtils.hideError();
        });
    }

    handleCubeScanned(cubeState) {
        this.cubeState = cubeState;
        console.log('Cube scanned:', cubeState);

        // Update 3D visualization
        this.cube3D.updateColors(cubeState);
        window.CubeUtils.showStatus('3D model updated!', 'success');

        // Solve the cube
        setTimeout(() => {
            this.solveCube(cubeState);
        }, 1000);
    }

    solveCube(cubeState) {
        window.CubeUtils.showStatus('Computing solution...', 'warning');

        try {
            // First check if we have tracked scramble moves (from shuffle)
            let solution = this.getSolutionFromScramble();
            
            if (!solution) {
                // Fall back to solver (for manually colored or scanned cubes)
                solution = this.solver.solve(cubeState);
            }
            
            console.log('Solution found:', solution);

            window.CubeUtils.showStatus(
                `Solution found! ${solution.length} moves.`,
                'success'
            );

            // Create solution animator in a separate container
            setTimeout(() => {
                this.showSolution(solution);
            }, 500);

        } catch (error) {
            console.error('Solving error:', error);
            window.CubeUtils.showError('Failed to solve cube: ' + error.message);
        }
    }

    showSolution(solution) {
        // Create a new 3D cube for the solution animation
        this.solutionCube = new Cube3D('solution-container');
        this.solutionCube.updateColors(this.cubeState);
        this.solutionCube.setAutoRotate(false);

        // Create animator - pass the initial cube state for state tracking
        this.animator = new SolutionAnimator(this.solutionCube);
        this.animator.loadSolution(solution, this.cubeState);

        // Show instructions
        window.CubeUtils.showStatus(
            'Solution ready! Use the controls to play the animation.',
            'success'
        );
    }

    startNewScan() {
        // Reset everything
        this.scanner.reset();
        this.cubeState = null;

        // Hide solution section
        document.getElementById('solution-section').classList.add('hidden');

        // Reset 3D view
        this.cube3D.resetView();
        
        // Show scanning section
        document.getElementById('scanning-section').classList.remove('hidden');

        // Hide manual coloring mode if active
        if (this.manualColoringActive) {
            this.toggleManualColoring();
        }

        window.CubeUtils.showStatus('Ready to scan a new cube!', 'success');
        setTimeout(() => window.CubeUtils.hideStatus(), 2000);
    }

    toggleManualColoring() {
        this.manualColoringActive = !this.manualColoringActive;
        const colorPicker = document.getElementById('color-picker');
        const solveBtn = document.getElementById('solve-manual-btn');
        const manualBtn = document.getElementById('manual-color-btn');

        if (this.manualColoringActive) {
            colorPicker.classList.remove('hidden');
            solveBtn.classList.remove('hidden');
            manualBtn.textContent = 'Exit Manual Mode';
            manualBtn.classList.remove('btn-warning');
            manualBtn.classList.add('btn-danger');
            this.cube3D.enableManualColoring(true, 'R');
            window.CubeUtils.showStatus('Click on cube faces to color them. Select a color from the palette.', 'success');
        } else {
            colorPicker.classList.add('hidden');
            solveBtn.classList.add('hidden');
            manualBtn.textContent = 'Manual Coloring';
            manualBtn.classList.remove('btn-danger');
            manualBtn.classList.add('btn-warning');
            this.cube3D.enableManualColoring(false);
            window.CubeUtils.hideStatus();
        }
    }

    solveManualCube() {
        // Get cube state from 3D model
        const cubeState = this.cube3D.getCubeState();
        
        // Validate
        const validation = window.CubeUtils.validateCubeState(cubeState);
        if (!validation.valid) {
            window.CubeUtils.showError(
                'Invalid cube configuration:\n' + validation.errors.join('\n') +
                '\n\nMake sure each color appears exactly 9 times.'
            );
            return;
        }

        // Exit manual mode
        this.toggleManualColoring();

        // Clear any tracked scramble - manual cube can't use reverse scramble
        this.lastScrambleMoves = null;

        // Solve the manually colored cube
        this.cubeState = cubeState;
        this.solveCube(cubeState);
    }

    saveCubeState() {
        // Get current cube state
        const cubeState = this.cube3D.getCubeState();
        
        // Validate before saving
        const validation = window.CubeUtils.validateCubeState(cubeState);
        if (!validation.valid) {
            window.CubeUtils.showError(
                'Cannot save invalid cube configuration:\n' + validation.errors.join('\n')
            );
            return;
        }

        // Prompt for name
        const name = prompt('Enter a name for this cube configuration:', 'My Cube ' + new Date().toLocaleDateString());
        if (!name) return;

        // Get existing saved cubes
        const savedCubes = JSON.parse(localStorage.getItem('rubikCubeSaves') || '[]');
        
        // Add new save
        savedCubes.push({
            id: Date.now(),
            name: name,
            date: new Date().toISOString(),
            state: cubeState
        });

        // Save to localStorage
        localStorage.setItem('rubikCubeSaves', JSON.stringify(savedCubes));
        
        window.CubeUtils.showStatus('Cube saved successfully!', 'success');
        setTimeout(() => window.CubeUtils.hideStatus(), 2000);
    }

    showSavedCubes() {
        const savedCubes = JSON.parse(localStorage.getItem('rubikCubeSaves') || '[]');
        const container = document.getElementById('saved-cubes-container');
        const listEl = document.getElementById('saved-cubes-list');
        
        if (savedCubes.length === 0) {
            container.innerHTML = '<p style="color: #666;">No saved cubes yet.</p>';
        } else {
            container.innerHTML = savedCubes.map(save => `
                <div class="saved-cube-item">
                    <div class="saved-cube-info">
                        <div class="saved-cube-name">${save.name}</div>
                        <div class="saved-cube-date">${new Date(save.date).toLocaleString()}</div>
                    </div>
                    <div class="saved-cube-actions">
                        <button class="btn btn-success" onclick="app.loadCubeState(${save.id})">Load</button>
                        <button class="btn btn-danger" onclick="app.deleteCubeState(${save.id})">Delete</button>
                    </div>
                </div>
            `).join('');
        }
        
        listEl.classList.remove('hidden');
    }

    loadCubeState(id) {
        const savedCubes = JSON.parse(localStorage.getItem('rubikCubeSaves') || '[]');
        const save = savedCubes.find(s => s.id === id);
        
        if (!save) {
            window.CubeUtils.showError('Saved cube not found!');
            return;
        }

        // Load the cube state
        this.cube3D.updateColors(save.state);
        this.cubeState = save.state;
        
        // Close the saved cubes list
        document.getElementById('saved-cubes-list').classList.add('hidden');
        
        window.CubeUtils.showStatus(`Loaded: ${save.name}`, 'success');
        setTimeout(() => window.CubeUtils.hideStatus(), 2000);
    }

    deleteCubeState(id) {
        if (!confirm('Are you sure you want to delete this saved cube?')) return;
        
        let savedCubes = JSON.parse(localStorage.getItem('rubikCubeSaves') || '[]');
        savedCubes = savedCubes.filter(s => s.id !== id);
        localStorage.setItem('rubikCubeSaves', JSON.stringify(savedCubes));
        
        // Refresh the list
        this.showSavedCubes();
        
        window.CubeUtils.showStatus('Cube deleted.', 'success');
        setTimeout(() => window.CubeUtils.hideStatus(), 2000);
    }

    shuffleCube() {
        const scrambledState = this.generateScrambledCube();
        this.cube3D.updateColors(scrambledState);
        this.cubeState = scrambledState; // Store for solving
        window.CubeUtils.showStatus(`Cube shuffled with ${this.lastScrambleMoves.length} moves!`, 'success');
        setTimeout(() => window.CubeUtils.hideStatus(), 2000);
    }

    loadTemplate(templateName) {
        let state;
        
        switch(templateName) {
            case 'solved':
                state = {
                    U: ['W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W'],
                    R: ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R'],
                    F: ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G'],
                    D: ['Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y'],
                    L: ['O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O'],
                    B: ['B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B']
                };
                break;
                
            case 'scrambled':
                state = this.generateScrambledCube();
                break;
                
            case 'checkerboard':
                state = {
                    U: ['W', 'Y', 'W', 'Y', 'W', 'Y', 'W', 'Y', 'W'],
                    R: ['R', 'O', 'R', 'O', 'R', 'O', 'R', 'O', 'R'],
                    F: ['G', 'B', 'G', 'B', 'G', 'B', 'G', 'B', 'G'],
                    D: ['Y', 'W', 'Y', 'W', 'Y', 'W', 'Y', 'W', 'Y'],
                    L: ['O', 'R', 'O', 'R', 'O', 'R', 'O', 'R', 'O'],
                    B: ['B', 'G', 'B', 'G', 'B', 'G', 'B', 'G', 'B']
                };
                break;
                
            case 'cross':
                state = {
                    U: ['W', 'R', 'W', 'R', 'W', 'R', 'W', 'R', 'W'],
                    R: ['R', 'W', 'R', 'W', 'R', 'W', 'R', 'W', 'R'],
                    F: ['G', 'Y', 'G', 'Y', 'G', 'Y', 'G', 'Y', 'G'],
                    D: ['Y', 'G', 'Y', 'G', 'Y', 'G', 'Y', 'G', 'Y'],
                    L: ['O', 'B', 'O', 'B', 'O', 'B', 'O', 'B', 'O'],
                    B: ['B', 'O', 'B', 'O', 'B', 'O', 'B', 'O', 'B']
                };
                break;
                
            default:
                state = this.generateScrambledCube();
        }
        
        this.cube3D.updateColors(state);
        document.getElementById('templates-list').classList.add('hidden');
        window.CubeUtils.showStatus(`Template loaded: ${templateName}`, 'success');
        setTimeout(() => window.CubeUtils.hideStatus(), 2000);
    }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.app = new RubikCubeApp();
    });
} else {
    window.app = new RubikCubeApp();
}
