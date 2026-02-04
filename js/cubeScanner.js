// Cube scanner module - handles camera/image input and face scanning

class CubeScanner {
    constructor() {
        this.cubeState = {
            U: null, // White (Top)
            R: null, // Red (Right)
            F: null, // Green (Front)
            D: null, // Yellow (Bottom)
            L: null, // Orange (Left)
            B: null  // Blue (Back)
        };
        
        this.currentFace = 0;
        this.faceOrder = ['U', 'R', 'F', 'D', 'L', 'B'];
        this.colorDetector = new ColorDetector();
        this.stream = null;
        
        this.initializeElements();
        this.attachEventListeners();
    }

    initializeElements() {
        this.video = document.getElementById('video');
        this.cameraCanvas = document.getElementById('camera-canvas');
        this.previewCanvas = document.getElementById('preview-canvas');
        this.cameraContainer = document.getElementById('camera-container');
        this.previewContainer = document.getElementById('preview-container');
        this.colorGrid = document.getElementById('color-grid');
        this.fileInput = document.getElementById('file-input');
        
        this.currentDetectedColors = null;
    }

    attachEventListeners() {
        // Camera button
        document.getElementById('use-camera-btn').addEventListener('click', () => {
            this.startCamera();
        });

        // Upload button
        document.getElementById('upload-image-btn').addEventListener('click', () => {
            this.fileInput.click();
        });

        // File input
        this.fileInput.addEventListener('change', (e) => {
            this.handleFileUpload(e);
        });

        // Capture button
        document.getElementById('capture-btn').addEventListener('click', () => {
            this.captureFrame();
        });

        // Stop camera button
        document.getElementById('stop-camera-btn').addEventListener('click', () => {
            this.stopCamera();
        });

        // Confirm face button
        document.getElementById('confirm-face-btn').addEventListener('click', () => {
            this.confirmFace();
        });

        // Retake button
        document.getElementById('retake-btn').addEventListener('click', () => {
            this.retakeFace();
        });
    }

    async startCamera() {
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'environment',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            });

            this.video.srcObject = this.stream;
            this.cameraContainer.classList.remove('hidden');
            window.CubeUtils.showStatus('Camera started. Align cube face with grid.', 'success');
        } catch (error) {
            console.error('Camera error:', error);
            window.CubeUtils.showError('Could not access camera. Please check permissions or upload an image instead.');
        }
    }

    stopCamera() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
            this.video.srcObject = null;
            this.cameraContainer.classList.add('hidden');
            window.CubeUtils.hideStatus();
        }
    }

    captureFrame() {
        if (!this.video.videoWidth) {
            window.CubeUtils.showError('Camera not ready. Please wait.');
            return;
        }

        // Set canvas size to match video
        this.cameraCanvas.width = this.video.videoWidth;
        this.cameraCanvas.height = this.video.videoHeight;

        // Draw current frame
        const ctx = this.cameraCanvas.getContext('2d');
        ctx.drawImage(this.video, 0, 0);

        // Process the captured frame
        this.processImage(this.cameraCanvas);
    }

    handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                // Draw to canvas
                this.cameraCanvas.width = img.width;
                this.cameraCanvas.height = img.height;
                const ctx = this.cameraCanvas.getContext('2d');
                ctx.drawImage(img, 0, 0);

                // Process the image
                this.processImage(this.cameraCanvas);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    processImage(canvas) {
        if (!window.CubeUtils.isCvReady()) {
            window.CubeUtils.showError('Computer vision is still loading. Please wait a moment and try again.');
            return;
        }

        try {
            window.CubeUtils.showStatus('Detecting colors...', 'warning');

            // Detect colors
            const colors = this.colorDetector.detectColorsEnhanced(canvas);
            
            // Validate
            const validation = this.colorDetector.validateColors(colors);
            if (!validation.valid) {
                window.CubeUtils.showError(validation.message);
                return;
            }

            this.currentDetectedColors = colors;

            // Show preview
            this.showPreview(canvas, colors);
            window.CubeUtils.showStatus('Colors detected! Review and confirm.', 'success');

        } catch (error) {
            console.error('Processing error:', error);
            window.CubeUtils.showError('Failed to process image: ' + error.message);
        }
    }

    showPreview(sourceCanvas, colors) {
        // Show preview section
        this.previewContainer.classList.remove('hidden');
        this.cameraContainer.classList.add('hidden');

        // Draw preview
        this.previewCanvas.width = 400;
        this.previewCanvas.height = 400;
        const ctx = this.previewCanvas.getContext('2d');
        
        // Scale source to fit
        ctx.drawImage(sourceCanvas, 0, 0, 400, 400);

        // Show color grid
        this.colorGrid.innerHTML = '';
        colors.forEach(({ color, rgb, hsv }) => {
            const cell = document.createElement('div');
            cell.className = 'color-cell';
            cell.style.backgroundColor = window.CubeUtils.CUBE_COLORS[color].hex;
            cell.title = `${window.CubeUtils.CUBE_COLORS[color].name}`;
            
            // Add Debug Info if available
            if (hsv) {
               cell.title += ` | HSV: ${hsv[0]},${hsv[1]},${hsv[2]}`;
               // Create a small text overlay on the cell for debugging
               const debugText = document.createElement('span');
               debugText.style.fontSize = '9px';
               debugText.style.color = 'black';
               debugText.style.textShadow = '0 0 2px white';
               debugText.style.position = 'absolute';
               debugText.style.bottom = '2px';
               debugText.style.left = '2px';
               debugText.innerText = `H:${hsv[0]}`;
               cell.style.position = 'relative';
               cell.appendChild(debugText);
            }
            
            // Allow manual color correction
            cell.addEventListener('click', () => {
                this.editColor(cell, color);
            });
            
            this.colorGrid.appendChild(cell);
        });
    }

    editColor(cell, currentColor) {
        // Simple color picker dialog
        const colors = Object.keys(window.CubeUtils.CUBE_COLORS);
        const newColorIndex = (colors.indexOf(currentColor) + 1) % colors.length;
        const newColor = colors[newColorIndex];
        
        cell.style.backgroundColor = window.CubeUtils.CUBE_COLORS[newColor].hex;
        cell.title = window.CubeUtils.CUBE_COLORS[newColor].name;

        // Update in detected colors
        const index = Array.from(this.colorGrid.children).indexOf(cell);
        this.currentDetectedColors[index].color = newColor;
    }

    confirmFace() {
        if (!this.currentDetectedColors) return;

        const faceName = this.faceOrder[this.currentFace];
        const colorArray = this.currentDetectedColors.map(c => c.color);
        
        // Store face data
        this.cubeState[faceName] = colorArray;
        // Store raw data for post-processing
        this.rawColors[faceName] = [...this.currentDetectedColors];

        // Update UI
        this.updateFaceIndicator(faceName, true);

        // Move to next face
        this.currentFace++;

        if (this.currentFace >= this.faceOrder.length) {
            // All faces scanned
            this.completeScan();
        } else {
            // Ready for next face
            const nextFace = this.faceOrder[this.currentFace];
            this.updateFaceIndicator(nextFace, false);
            this.resetForNextFace();
            window.CubeUtils.showStatus(
                `Face ${this.currentFace}/6 complete. Now scan: ${window.CubeUtils.FACE_NAMES[nextFace]}`,
                'success'
            );
        }
    }

    retakeFace() {
        this.previewContainer.classList.add('hidden');
        if (this.stream) {
            this.cameraContainer.classList.remove('hidden');
        }
        this.currentDetectedColors = null;
    }

    resetForNextFace() {
        this.previewContainer.classList.add('hidden');
        this.currentDetectedColors = null;
        
        if (this.stream) {
            this.cameraContainer.classList.remove('hidden');
        }
    }

    updateFaceIndicator(face, completed) {
        const indicator = document.querySelector(`[data-face="${face}"]`);
        if (completed) {
            indicator.classList.add('scanned');
            indicator.classList.remove('active');
        } else {
            indicator.classList.add('active');
        }
    }

    completeScan() {
        this.stopCamera();
        this.previewContainer.classList.add('hidden');

        // Allow K-Means refinement if we have all data
        if (this.rawColors && Object.keys(this.rawColors).length === 6) {
            try {
                window.CubeUtils.showStatus('Refining colors with global clustering...', 'info');
                const refinedState = this.colorDetector.refineWithKMeans(this.rawColors);
                if (refinedState) {
                    this.cubeState = refinedState;
                    console.log('K-Means Refinement Applied:', this.cubeState);
                }
            } catch (e) {
                console.error('K-Means refinement failed:', e);
            }
        }

        // Validate complete cube state
        const validation = window.CubeUtils.validateCubeState(this.cubeState);
        
        if (!validation.valid) {
            window.CubeUtils.showError(
                'Cube scan validation failed:\n' + validation.errors.join('\n') +
                '\nPlease scan again.'
            );
            this.reset();
            return;
        }

        // Trigger cube complete event
        window.CubeUtils.showStatus('Scan complete! Building 3D model...', 'success');
        
        const event = new CustomEvent('cube-scanned', {
            detail: { cubeState: this.cubeState }
        });
        document.dispatchEvent(event);
    }

    reset() {
        this.currentFace = 0;
        this.cubeState = {
            U: null, R: null, F: null, D: null, L: null, B: null
        };
        this.rawColors = {}; // Store raw color data for global clustering
        
        // Reset indicators
        document.querySelectorAll('.face-indicator').forEach(indicator => {
            indicator.classList.remove('scanned', 'active');
        });
        
        this.updateFaceIndicator(this.faceOrder[0], false);
        this.currentDetectedColors = null;
    }

    getCubeState() {
        return this.cubeState;
    }
}

// Export
window.CubeScanner = CubeScanner;
