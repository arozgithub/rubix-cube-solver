// 3D Cube visualization using Three.js

class Cube3D {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.cubeState = null;
        this.cubelets = [];
        this.animating = false;
        
        this.initScene();
        this.initCube();
        this.initControls();
        this.animate();
    }

    initScene() {
        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xf5f5f5);

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            50,
            this.container.clientWidth / this.container.clientHeight,
            0.1,
            1000
        );
        this.camera.position.set(5, 5, 5);
        this.camera.lookAt(0, 0, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
        directionalLight.position.set(10, 10, 10);
        this.scene.add(directionalLight);

        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize());
    }

    initCube() {
        // Create a group for the entire cube
        this.cubeGroup = new THREE.Group();
        this.scene.add(this.cubeGroup);

        // Create 3x3x3 = 27 cubelets
        const size = 0.95; // Size of each cubelet
        const gap = 0.05; // Gap between cubelets
        const offset = -1; // Center offset

        for (let x = 0; x < 3; x++) {
            for (let y = 0; y < 3; y++) {
                for (let z = 0; z < 3; z++) {
                    const cubelet = this.createCubelet(size);
                    cubelet.position.set(
                        offset + x * (size + gap),
                        offset + y * (size + gap),
                        offset + z * (size + gap)
                    );
                    
                    cubelet.userData = { x, y, z };
                    
                    // Color all faces with neutral gray initially (not black)
                    cubelet.material.forEach(mat => {
                        mat.color.setHex(0x333333); // Dark gray instead of black
                    });
                    
                    this.cubelets.push(cubelet);
                    this.cubeGroup.add(cubelet);
                }
            }
        }
    }

    createCubelet(size) {
        const geometry = new THREE.BoxGeometry(size, size, size);
        
        // Create materials for each face - start with dark gray (inner faces)
        const materials = [
            new THREE.MeshPhongMaterial({ color: 0x333333 }), // Right
            new THREE.MeshPhongMaterial({ color: 0x333333 }), // Left
            new THREE.MeshPhongMaterial({ color: 0x333333 }), // Top
            new THREE.MeshPhongMaterial({ color: 0x333333 }), // Bottom
            new THREE.MeshPhongMaterial({ color: 0x333333 }), // Front
            new THREE.MeshPhongMaterial({ color: 0x333333 })  // Back
        ];

        const cubelet = new THREE.Mesh(geometry, materials);
        
        // Add edge lines
        const edges = new THREE.EdgesGeometry(geometry);
        const line = new THREE.LineSegments(
            edges,
            new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 })
        );
        cubelet.add(line);

        return cubelet;
    }

    initControls() {
        this.isDragging = false;
        this.previousMousePosition = { x: 0, y: 0 };
        this.autoRotate = true;
        this.manualColorMode = false;
        this.selectedColor = 'R';

        // Raycaster for click detection
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();

        // Mouse controls
        this.renderer.domElement.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.autoRotate = false;
            this.previousMousePosition = { x: e.offsetX, y: e.offsetY };
        });

        this.renderer.domElement.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const deltaX = e.offsetX - this.previousMousePosition.x;
                const deltaY = e.offsetY - this.previousMousePosition.y;

                const moveSpeed = 0.005;

                // Trackball-style rotation:
                // Rotate around axes perpendicular to the mouse movement in Camera space.
                
                // Horizontal movement (X) -> Rotate around Camera UP axis
                const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
                this.cubeGroup.rotateOnWorldAxis(cameraUp, deltaX * moveSpeed);
                
                // Vertical movement (Y) -> Rotate around Camera RIGHT axis
                const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
                this.cubeGroup.rotateOnWorldAxis(cameraRight, deltaY * moveSpeed);
            }

            this.previousMousePosition = { x: e.offsetX, y: e.offsetY };
        });

        this.renderer.domElement.addEventListener('mouseup', (e) => {
            this.isDragging = false;
        });

        this.renderer.domElement.addEventListener('click', (e) => {
            if (this.manualColorMode && !this.isDragging) {
                this.handleCubeClick(e);
            }
        });

        // Touch controls
        this.renderer.domElement.addEventListener('touchstart', (e) => {
            this.isDragging = true;
            this.autoRotate = false;
            const touch = e.touches[0];
            this.previousMousePosition = {
                x: touch.clientX,
                y: touch.clientY
            };
        });

        this.renderer.domElement.addEventListener('touchmove', (e) => {
            if (this.isDragging && e.touches.length > 0) {
                const touch = e.touches[0];
                const deltaX = touch.clientX - this.previousMousePosition.x;
                const deltaY = touch.clientY - this.previousMousePosition.y;

                const moveSpeed = 0.005;

                // Horizontal drag -> Rotate around Camera UP
                const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();
                this.cubeGroup.rotateOnWorldAxis(cameraUp, deltaX * moveSpeed);
                
                // Vertical drag -> Rotate around Camera RIGHT
                const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
                this.cubeGroup.rotateOnWorldAxis(cameraRight, deltaY * moveSpeed);

                this.previousMousePosition = {
                    x: touch.clientX,
                    y: touch.clientY
                };
                
                // Prevent default scrolling behavior
                e.preventDefault();
            }
        });

        this.renderer.domElement.addEventListener('touchend', () => {
            this.isDragging = false;
        });
    }

    updateColors(cubeState) {
        this.cubeState = cubeState;

        // First, reset all faces to neutral gray
        this.cubelets.forEach(cubelet => {
            cubelet.material.forEach(mat => {
                mat.color.setHex(0x333333); // Inner faces stay gray
            });
        });

        // Map face indices to cubelet positions
        // U (Top) - White
        this.updateFaceColors('U', cubeState.U, 2, [
            [0,2,0], [1,2,0], [2,2,0],
            [0,2,1], [1,2,1], [2,2,1],
            [0,2,2], [1,2,2], [2,2,2]
        ]);

        // D (Bottom) - Yellow
        this.updateFaceColors('D', cubeState.D, 3, [
            [0,0,2], [1,0,2], [2,0,2],
            [0,0,1], [1,0,1], [2,0,1],
            [0,0,0], [1,0,0], [2,0,0]
        ]);

        // R (Right) - Red
        this.updateFaceColors('R', cubeState.R, 0, [
            [2,2,2], [2,2,1], [2,2,0],
            [2,1,2], [2,1,1], [2,1,0],
            [2,0,2], [2,0,1], [2,0,0]
        ]);

        // L (Left) - Orange
        this.updateFaceColors('L', cubeState.L, 1, [
            [0,2,0], [0,2,1], [0,2,2],
            [0,1,0], [0,1,1], [0,1,2],
            [0,0,0], [0,0,1], [0,0,2]
        ]);

        // F (Front) - Green
        this.updateFaceColors('F', cubeState.F, 4, [
            [0,2,2], [1,2,2], [2,2,2],
            [0,1,2], [1,1,2], [2,1,2],
            [0,0,2], [1,0,2], [2,0,2]
        ]);

        // B (Back) - Blue
        this.updateFaceColors('B', cubeState.B, 5, [
            [2,2,0], [1,2,0], [0,2,0],
            [2,1,0], [1,1,0], [0,1,0],
            [2,0,0], [1,0,0], [0,0,0]
        ]);
    }

    updateFaceColors(faceName, colors, materialIndex, positions) {
        if (!Array.isArray(colors) || colors.length < positions.length) {
            console.warn('Invalid face color array', { faceName, colors });
            return;
        }
        positions.forEach((pos, i) => {
            const cubelet = this.findCubelet(pos[0], pos[1], pos[2]);
            if (cubelet) {
                const color = colors[i];
                const colorDef = window.CubeUtils?.CUBE_COLORS?.[color];
                if (!colorDef) {
                    console.warn('Invalid color code in cube state', { faceName, index: i, color });
                    return;
                }
                const hexColor = colorDef.hex;
                cubelet.material[materialIndex].color.setHex(parseInt(hexColor.replace('#', '0x')));
            }
        });
    }

    findCubelet(x, y, z) {
        return this.cubelets.find(c => 
            c.userData.x === x && 
            c.userData.y === y && 
            c.userData.z === z
        );
    }

    resetView() {
        this.camera.position.set(5, 5, 5);
        this.camera.lookAt(0, 0, 0);
        this.cubeGroup.rotation.set(0.3, 0.5, 0);
    }

    setAutoRotate(enabled) {
        this.autoRotate = enabled;
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.autoRotate && !this.isDragging && !this.animating) {
            this.cubeGroup.rotation.y += 0.005;
        }

        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    }

    // Highlight a specific face during animation
    highlightFace(face) {
        // Reset all cubelets
        this.cubelets.forEach(cubelet => {
            cubelet.material.forEach(mat => {
                mat.emissive.setHex(0x000000);
            });
        });

        // Highlight the rotating face
        const faceMap = {
            'R': { axis: 'x', value: 2 },
            'L': { axis: 'x', value: 0 },
            'U': { axis: 'y', value: 2 },
            'D': { axis: 'y', value: 0 },
            'F': { axis: 'z', value: 2 },
            'B': { axis: 'z', value: 0 }
        };

        const faceData = faceMap[face.charAt(0)];
        if (faceData) {
            this.cubelets.forEach(cubelet => {
                if (cubelet.userData[faceData.axis] === faceData.value) {
                    cubelet.material.forEach(mat => {
                        mat.emissive.setHex(0x222222);
                    });
                }
            });
        }
    }

    clearHighlight() {
        this.cubelets.forEach(cubelet => {
            cubelet.material.forEach(mat => {
                mat.emissive.setHex(0x000000);
            });
        });
    }

    enableManualColoring(enabled, selectedColor = 'R') {
        this.manualColorMode = enabled;
        this.selectedColor = selectedColor;
        this.autoRotate = !enabled;
        this.renderer.domElement.style.cursor = enabled ? 'pointer' : 'grab';
    }

    setSelectedColor(color) {
        this.selectedColor = color;
    }

    handleCubeClick(event) {
        // Calculate mouse position in normalized device coordinates
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        // Update the picking ray
        this.raycaster.setFromCamera(this.mouse, this.camera);

        // Calculate objects intersecting the ray
        const intersects = this.raycaster.intersectObjects(this.cubelets, false);

        if (intersects.length > 0) {
            const cubelet = intersects[0].object;
            const faceIndex = intersects[0].face.materialIndex;
            
            // Color the clicked face
            const hexColor = window.CubeUtils.CUBE_COLORS[this.selectedColor].hex;
            cubelet.material[faceIndex].color.setHex(parseInt(hexColor.replace('#', '0x')));
            
            // Flash effect
            cubelet.material[faceIndex].emissive.setHex(0x444444);
            setTimeout(() => {
                cubelet.material[faceIndex].emissive.setHex(0x000000);
            }, 150);
        }
    }

    getCubeState() {
        // Extract current cube state from the 3D model
        const state = {
            U: [],
            R: [],
            F: [],
            D: [],
            L: [],
            B: []
        };

        // Map positions to faces (same as updateFaceColors)
        const faceMapping = [
            { face: 'U', materialIndex: 2, positions: [
                [0,2,0], [1,2,0], [2,2,0],
                [0,2,1], [1,2,1], [2,2,1],
                [0,2,2], [1,2,2], [2,2,2]
            ]},
            { face: 'D', materialIndex: 3, positions: [
                [0,0,2], [1,0,2], [2,0,2],
                [0,0,1], [1,0,1], [2,0,1],
                [0,0,0], [1,0,0], [2,0,0]
            ]},
            { face: 'R', materialIndex: 0, positions: [
                [2,2,2], [2,2,1], [2,2,0],
                [2,1,2], [2,1,1], [2,1,0],
                [2,0,2], [2,0,1], [2,0,0]
            ]},
            { face: 'L', materialIndex: 1, positions: [
                [0,2,0], [0,2,1], [0,2,2],
                [0,1,0], [0,1,1], [0,1,2],
                [0,0,0], [0,0,1], [0,0,2]
            ]},
            { face: 'F', materialIndex: 4, positions: [
                [0,2,2], [1,2,2], [2,2,2],
                [0,1,2], [1,1,2], [2,1,2],
                [0,0,2], [1,0,2], [2,0,2]
            ]},
            { face: 'B', materialIndex: 5, positions: [
                [2,2,0], [1,2,0], [0,2,0],
                [2,1,0], [1,1,0], [0,1,0],
                [2,0,0], [1,0,0], [0,0,0]
            ]}
        ];

        faceMapping.forEach(({ face, materialIndex, positions }) => {
            positions.forEach(pos => {
                const cubelet = this.findCubelet(pos[0], pos[1], pos[2]);
                if (cubelet) {
                    const color = cubelet.material[materialIndex].color;
                    // Find closest color match
                    const rgb = [color.r * 255, color.g * 255, color.b * 255];
                    const colorCode = window.CubeUtils.getClosestColor(rgb);
                    state[face].push(colorCode);
                }
            });
        });

        return state;
    }
}

// Export
window.Cube3D = Cube3D;
