// Solution Animator - Animates the solving steps in 3D
// Uses state-based color updates instead of physical cubelet rotation

class SolutionAnimator {
    constructor(cube3D) {
        this.cube3D = cube3D;
        this.solution = [];
        this.currentMoveIndex = 0;
        this.isPlaying = false;
        this.animationSpeed = 1; // 1x speed
        this.baseAnimationDuration = 500; // ms per move
        
        // Track cube state for color updates
        this.cubeState = null;
        this.initialState = null;
        this.stateHistory = [];
        
        this.initControls();
    }

    initControls() {
        // Play/Pause button
        this.playPauseBtn = document.getElementById('play-pause-btn');
        this.playPauseBtn.addEventListener('click', () => {
            this.togglePlayPause();
        });

        // Step forward
        document.getElementById('step-forward-btn').addEventListener('click', () => {
            this.stepForward();
        });

        // Step backward
        document.getElementById('step-back-btn').addEventListener('click', () => {
            this.stepBackward();
        });

        // Restart
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.restart();
        });

        // Speed control
        const speedSlider = document.getElementById('speed-slider');
        speedSlider.addEventListener('input', (e) => {
            this.animationSpeed = parseFloat(e.target.value);
            document.getElementById('speed-value').textContent = this.animationSpeed + 'x';
        });
    }

    loadSolution(solution, initialCubeState) {
        this.solution = solution;
        this.currentMoveIndex = 0;
        this.isPlaying = false;
        
        // Store initial cube state
        this.initialState = JSON.parse(JSON.stringify(initialCubeState));
        this.cubeState = JSON.parse(JSON.stringify(initialCubeState));
        this.stateHistory = [JSON.parse(JSON.stringify(initialCubeState))];
        
        // Update UI
        document.getElementById('total-moves').textContent = solution.length;
        document.getElementById('current-move').textContent = '0';
        this.updateMoveDisplay();
        
        // Show solution section
        document.getElementById('solution-section').classList.remove('hidden');
    }

    togglePlayPause() {
        if (this.isPlaying) {
            this.pause();
        } else {
            this.play();
        }
    }

    play() {
        if (this.currentMoveIndex >= this.solution.length) {
            this.restart();
            return;
        }

        this.isPlaying = true;
        this.playPauseBtn.textContent = '⏸️';
        this.playPauseBtn.title = 'Pause';
        
        this.playNextMove();
    }

    pause() {
        this.isPlaying = false;
        this.playPauseBtn.textContent = '▶️';
        this.playPauseBtn.title = 'Play';
    }

    async playNextMove() {
        if (!this.isPlaying || this.currentMoveIndex >= this.solution.length) {
            this.pause();
            return;
        }

        const move = this.solution[this.currentMoveIndex];
        await this.animateMove(move);
        
        this.currentMoveIndex++;
        this.updateMoveDisplay();

        if (this.isPlaying) {
            setTimeout(() => this.playNextMove(), 100);
        }
    }

    async stepForward() {
        if (this.currentMoveIndex >= this.solution.length) return;
        
        this.pause();
        const move = this.solution[this.currentMoveIndex];
        await this.animateMove(move);
        
        this.currentMoveIndex++;
        this.updateMoveDisplay();
    }

    async stepBackward() {
        if (this.currentMoveIndex <= 0) return;
        
        this.pause();
        this.currentMoveIndex--;
        
        // Restore previous state from history
        this.cubeState = JSON.parse(JSON.stringify(this.stateHistory[this.currentMoveIndex]));
        this.cube3D.updateColors(this.cubeState);
        
        this.updateMoveDisplay();
        this.cube3D.clearHighlight();
    }

    restart() {
        this.pause();
        this.currentMoveIndex = 0;
        
        // Reset cube to initial state
        this.cubeState = JSON.parse(JSON.stringify(this.initialState));
        this.stateHistory = [JSON.parse(JSON.stringify(this.initialState))];
        this.cube3D.updateColors(this.cubeState);
        
        this.updateMoveDisplay();
        this.cube3D.clearHighlight();
    }

    async animateMove(move) {
        const duration = this.baseAnimationDuration / this.animationSpeed;
        
        // Parse move
        const face = move[0];
        const isPrime = move.includes("'");
        const isDouble = move.includes('2');

        // Highlight the rotating face
        this.cube3D.highlightFace(face);

        // Animate visual rotation only (cubelets return to original positions)
        await this.animateVisualRotation(face, isPrime, isDouble, duration);

        // Apply the move to our state tracking
        this.applyMoveToState(face, isPrime, isDouble);
        
        // Save state to history
        this.stateHistory.push(JSON.parse(JSON.stringify(this.cubeState)));
        
        // Update the 3D cube colors to reflect new state
        this.cube3D.updateColors(this.cubeState);

        // Clear highlight
        setTimeout(() => this.cube3D.clearHighlight(), 100);
    }

    async animateVisualRotation(face, isPrime, isDouble, duration) {
        return new Promise((resolve) => {
            // Get cubelets on this face
            const cubeletsToRotate = this.getCubeletsForFace(face);
            const axis = this.getFaceAxis(face);
            const direction = this.getRotationDirection(face, isPrime);
            const totalAngle = (Math.PI / 2) * (isDouble ? 2 : 1) * direction;

            // Create a pivot group
            const pivot = new THREE.Group();
            this.cube3D.scene.add(pivot);
            pivot.position.copy(this.cube3D.cubeGroup.position);

            // Store original local positions
            const originalPositions = cubeletsToRotate.map(c => c.position.clone());
            
            // Move cubelets to pivot
            cubeletsToRotate.forEach(cubelet => {
                this.cube3D.cubeGroup.remove(cubelet);
                pivot.add(cubelet);
            });

            const startTime = Date.now();

            const animate = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const eased = this.easeInOutCubic(progress);

                pivot.rotation[axis] = totalAngle * eased;

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    // Reset cubelets to original positions (no physical change)
                    cubeletsToRotate.forEach((cubelet, i) => {
                        pivot.remove(cubelet);
                        cubelet.position.copy(originalPositions[i]);
                        cubelet.rotation.set(0, 0, 0);
                        this.cube3D.cubeGroup.add(cubelet);
                    });
                    
                    this.cube3D.scene.remove(pivot);
                    resolve();
                }
            };

            animate();
        });
    }

    getCubeletsForFace(face) {
        const faceMap = {
            'R': { axis: 'x', value: 2 },
            'L': { axis: 'x', value: 0 },
            'U': { axis: 'y', value: 2 },
            'D': { axis: 'y', value: 0 },
            'F': { axis: 'z', value: 2 },
            'B': { axis: 'z', value: 0 }
        };

        const faceData = faceMap[face];
        return this.cube3D.cubelets.filter(cubelet => 
            cubelet.userData[faceData.axis] === faceData.value
        );
    }

    getFaceAxis(face) {
        return { 'R': 'x', 'L': 'x', 'U': 'y', 'D': 'y', 'F': 'z', 'B': 'z' }[face];
    }

    getRotationDirection(face, isPrime) {
        // Normal direction for each face
        const normalDir = { 'R': -1, 'L': 1, 'U': -1, 'D': 1, 'F': -1, 'B': 1 };
        return isPrime ? -normalDir[face] : normalDir[face];
    }

    // Apply move to our internal state using coordinate-based rotation
    applyMoveToState(face, isPrime, isDouble) {
        const move = face + (isDouble ? '2' : (isPrime ? "'" : ''));
        this.cubeState = this.applyMoveGeneric(this.cubeState, move);
    }

    applyMoveGeneric(state, move) {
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
        // Faces with positive normal rotate clockwise with negative angle (right-hand rule)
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
        // axis === 'z'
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

    easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    getInverseMove(move) {
        if (move.includes("'")) {
            return move.replace("'", '');
        } else if (move.includes('2')) {
            return move;
        } else {
            return move + "'";
        }
    }

    updateMoveDisplay() {
        document.getElementById('current-move').textContent = this.currentMoveIndex;
        
        if (this.currentMoveIndex < this.solution.length) {
            const move = this.solution[this.currentMoveIndex];
            const solver = new RubikSolver();
            const description = solver.getMoveDescription(move);
            document.getElementById('current-instruction').textContent = description;
        } else {
            document.getElementById('current-instruction').textContent = 'Solution complete!';
        }
    }

    getSolution() {
        return this.solution;
    }

    getCurrentMoveIndex() {
        return this.currentMoveIndex;
    }
}

// Export
window.SolutionAnimator = SolutionAnimator;
