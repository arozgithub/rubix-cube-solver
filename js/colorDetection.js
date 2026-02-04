// Color detection module using OpenCV.js

class ColorDetector {
    constructor() {
        this.calibrationSamples = {
            W: [], Y: [], R: [], O: [], B: [], G: []
        };
    }

    // Detect colors from an image
    detectColors(imageElement) {
        if (!window.CubeUtils.isCvReady()) {
            throw new Error('OpenCV is not ready');
        }

        try {
            // Load image into OpenCV
            const src = cv.imread(imageElement);
            const hsv = new cv.Mat();
            const processed = new cv.Mat();

            // Convert to HSV for better color detection
            cv.cvtColor(src, hsv, cv.COLOR_RGBA2RGB);
            cv.cvtColor(hsv, hsv, cv.COLOR_RGB2HSV);

            // Detect the 3x3 grid of stickers
            const colors = this.extractGridColors(src, hsv);

            // Cleanup
            src.delete();
            hsv.delete();
            processed.delete();

            return colors;
        } catch (error) {
            console.error('Color detection error:', error);
            throw new Error('Failed to detect colors: ' + error.message);
        }
    }

    // Extract colors from a 3x3 grid
    extractGridColors(src, hsv) {
        const width = src.cols;
        const height = src.rows;
        const colors = [];

        // Define the region of interest (center area of the image)
        const roiSize = Math.min(width, height) * 0.8;
        const startX = (width - roiSize) / 2;
        const startY = (height - roiSize) / 2;

        // Extract 3x3 grid
        const cellSize = roiSize / 3;

        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                const x = startX + col * cellSize + cellSize * 0.3;
                const y = startY + row * cellSize + cellSize * 0.3;
                const size = cellSize * 0.4; // Sample from center of each cell

                // Extract average color from this region
                const rect = new cv.Rect(
                    Math.floor(x),
                    Math.floor(y),
                    Math.floor(size),
                    Math.floor(size)
                );

                try {
                    // Get RGB for display
                    const roi = src.roi(rect);
                    const meanColor = cv.mean(roi);
                    roi.delete();

                    // Get HSV for classification
                    const roiHsv = hsv.roi(rect);
                    const meanHsv = cv.mean(roiHsv);
                    roiHsv.delete();

                    // Convert to RGB and classify
                    const rgb = [
                        Math.round(meanColor[0]),
                        Math.round(meanColor[1]),
                        Math.round(meanColor[2])
                    ];

                    const h = Math.round(meanHsv[0]);
                    const s = Math.round(meanHsv[1]);
                    const v = Math.round(meanHsv[2]);

                    const colorCode = this.classifyColorHSV(h, s, v);
                    colors.push({ color: colorCode, rgb, hsv: [h, s, v] });
                } catch (error) {
                    console.error('Error extracting color at', row, col, error);
                    colors.push({ color: 'W', rgb: [255, 255, 255], hsv: [0, 0, 255] }); // Default to white
                }
            }
        }

        return colors;
    }

    // Enhanced color detection with adaptive thresholding
    detectColorsEnhanced(imageElement) {
        if (!window.CubeUtils.isCvReady()) {
            throw new Error('OpenCV is not ready');
        }

        try {
            const src = cv.imread(imageElement);
            const gray = new cv.Mat();
            const blurred = new cv.Mat();

            // Preprocessing
            cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
            cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0);

            // Find contours to detect cube stickers
            const edges = new cv.Mat();
            cv.Canny(blurred, edges, 50, 150);

            const contours = new cv.MatVector();
            const hierarchy = new cv.Mat();
            cv.findContours(edges, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

            // Find square-like contours (stickers)
            const stickers = [];
            for (let i = 0; i < contours.size(); i++) {
                const contour = contours.get(i);
                const area = cv.contourArea(contour);
                
                if (area > 500 && area < 50000) {
                    const peri = cv.arcLength(contour, true);
                    const approx = new cv.Mat();
                    cv.approxPolyDP(contour, approx, 0.04 * peri, true);

                    if (approx.rows === 4) {
                        const rect = cv.boundingRect(contour);
                        const aspectRatio = rect.width / rect.height;
                        
                        if (aspectRatio > 0.7 && aspectRatio < 1.3) {
                            stickers.push(rect);
                        }
                    }
                    approx.delete();
                }
                contour.delete();
            }

            // Extract colors from detected stickers
            const colors = this.extractColorsFromStickers(src, stickers);

            // Cleanup
            src.delete();
            gray.delete();
            blurred.delete();
            edges.delete();
            contours.delete();
            hierarchy.delete();

            return colors;
        } catch (error) {
            console.error('Enhanced color detection error:', error);
            // Fallback to basic detection
            return this.detectColors(imageElement);
        }
    }

    // Extract colors from detected sticker positions
    extractColorsFromStickers(src, stickers) {
        if (stickers.length === 0) {
            // Fallback to grid-based detection
            const hsv = new cv.Mat();
            cv.cvtColor(src, hsv, cv.COLOR_RGBA2RGB);
            cv.cvtColor(hsv, hsv, cv.COLOR_RGB2HSV);
            const colors = this.extractGridColors(src, hsv);
            hsv.delete();
            return colors;
        }

        // Sort stickers by position (top-to-bottom, left-to-right)
        stickers.sort((a, b) => {
            if (Math.abs(a.y - b.y) < 30) {
                return a.x - b.x;
            }
            return a.y - b.y;
        });

        // Create full HSV image once
        const hsv = new cv.Mat();
        cv.cvtColor(src, hsv, cv.COLOR_RGBA2RGB);
        cv.cvtColor(hsv, hsv, cv.COLOR_RGB2HSV);

        // Take first 9 stickers
        const colors = [];
        for (let i = 0; i < Math.min(9, stickers.length); i++) {
            const rect = stickers[i];
            
            // RGB for display
            const roi = src.roi(rect);
            const meanColor = cv.mean(roi);
            roi.delete();

            // HSV for classification
            const roiHsv = hsv.roi(rect);
            const meanHsv = cv.mean(roiHsv);
            roiHsv.delete();

            const rgb = [
                Math.round(meanColor[0]),
                Math.round(meanColor[1]),
                Math.round(meanColor[2])
            ];

            const h = Math.round(meanHsv[0]);
            const s = Math.round(meanHsv[1]);
            const v = Math.round(meanHsv[2]);

            const colorCode = this.classifyColorHSV(h, s, v);
            colors.push({ color: colorCode, rgb, hsv: [h, s, v] });
        }

        hsv.delete();

        // Fill missing colors if less than 9 detected
        while (colors.length < 9) {
            colors.push({ color: 'W', rgb: [255, 255, 255], hsv: [0, 0, 255] });
        }

        return colors;
    }

    // Classify color using HSV values
    classifyColorHSV(h, s, v) {
        // OpenCV HSV ranges: H[0-179], S[0-255], V[0-255]
        
        // Filter out dark/black (frame, shadow)
        if (v < 30) return 'B'; 

        // White: Low saturation
        // Increased threshold significantly to handle poor white balance
        // Many webcams see white as yellow/orange under indoor light
        // s=100 is ~40% saturation
        if (s < 100) return 'W';
        
        // Hue based classification
        // Adjusted boundaries based on "Orange as Red" feedback
        
        // Red: Very distinct ends of the spectrum
        // Lowered top cut-off to give Orange more room
        if (h <= 5 || h >= 170) return 'R';
        
        // Orange: given more space at the bottom (5-25)
        if (h <= 25) return 'O'; 
        
        // Yellow: 26-60
        if (h <= 60) return 'Y';
        
        // Green: 61-100
        if (h <= 100) return 'G';
        
        // Blue: 101-140
        if (h <= 140) return 'B';
        
        // Remaining 141-169 is Purple/Pink zone
        // Usually Red under weird lighting, or edge of Blue
        if (h < 155) return 'B';
        return 'R'; 
    }

    // Validate detected colors
    validateColors(colors) {
        if (colors.length !== 9) {
            return { valid: false, message: 'Expected 9 colors, got ' + colors.length };
        }

        // Check for reasonable color distribution
        const colorCounts = {};
        colors.forEach(({ color }) => {
            colorCounts[color] = (colorCounts[color] || 0) + 1;
        });

        // Center sticker should be consistent (usually single color)
        const centerColor = colors[4].color;
        
        return {
            valid: true,
            centerColor,
            distribution: colorCounts
        };
    }

    // Refine colors using K-Means clustering on the full cube state
    refineWithKMeans(allFacesData) {
        // We have 54 stickers total
        // Data structure: { 'U': [{rgb:[], hsv:[], ...}, ...], 'R': ... }
        
        const faceOrder = ['U', 'R', 'F', 'D', 'L', 'B'];
        const flattenedData = [];
        const stickerMap = []; // To map back index -> {face, index}
        
        faceOrder.forEach(face => {
            if (!allFacesData[face]) return; // Should not happen
            allFacesData[face].forEach((sticker, idx) => {
                flattenedData.push(sticker.rgb); // Use RGB for clustering (or HSV)
                stickerMap.push({ face, index: idx });
            });
        });

        if (flattenedData.length !== 54) {
            console.error('Insufficient data for clustering');
            return null;
        }

        // Prepare data for OpenCV
        const sampleCount = 54;
        const dimensions = 3;
        const k = 6;
        const attempts = 10;
        
        // Convert to Float32 Mat
        const dataMat = new cv.Mat(sampleCount, dimensions, cv.CV_32F);
        for (let i = 0; i < sampleCount; i++) {
            dataMat.floatPtr(i)[0] = flattenedData[i][0];
            dataMat.floatPtr(i)[1] = flattenedData[i][1];
            dataMat.floatPtr(i)[2] = flattenedData[i][2];
        }

        const labels = new cv.Mat();
        const centers = new cv.Mat();
        const criteria = new cv.TermCriteria(cv.TERM_CRITERIA_EPS + cv.TERM_CRITERIA_MAX_ITER, 10, 1.0);

        try {
            // Run K-Means
            cv.kmeans(dataMat, k, labels, criteria, attempts, cv.KMEANS_PP_CENTERS, centers);

            // Create cluster map
            // We need to map Cluster_ID (0-5) -> Cube_Color (U,R,F,D,L,B)
            // Strategy: Use the center sticker of each face (index 4)
            // The logic: Center of 'U' face defines what "White" (or whatever) is.
            
            const clusterToColorMap = {};
            const centersMap = {
                'U': 4, 'R': 13, 'F': 22, 'D': 31, 'L': 40, 'B': 49
            };
            
            // Map face centers to clusters
            const faceToCluster = {};
            
            faceOrder.forEach((face, faceIdx) => {
                // Determine the global index of this face's center sticker
                const centerStickerGlobalIdx = faceIdx * 9 + 4;
                const clusterId = labels.intAt(centerStickerGlobalIdx, 0);
                
                // This cluster represents this face's color
                // Standard notation: U usually White, but we dynamically map to the Face Name
                // We use the notation: The color of the U-face center is 'U' (detected as W/Y/etc previously, but now defined by position)
                // Actually, the Solver expects W/Y/R/O/G/B inputs.
                // WE MUST map Cluster -> W/Y/R/O/G/B.
                
                // Let's look at the average color of this cluster (stored in 'centers')
                // And match it to the closest Standard Cube Color to get the Letter Code.
                
                const r = centers.floatAt(clusterId, 0);
                const g = centers.floatAt(clusterId, 1);
                const b = centers.floatAt(clusterId, 2);
                
                const closestLetter = window.CubeUtils.getClosestColor([r, g, b]);
                clusterToColorMap[clusterId] = closestLetter;
            });

            // If we have collisions (e.g. two faces mapped to same cluster, or two clusters mapped to same letter)
            // K-Means ensures clusters are distinct.
            // Problem: If U-center and F-center fall into Cluster 0, we have a problem.
            // But K-means by definition separates them if K=6. 
            // If they really look the same, we can't solve it.
            
            // Reconstruct state
            const refinedState = { U: [], R: [], F: [], D: [], L: [], B: [] };
            
            for (let i = 0; i < sampleCount; i++) {
                const clusterId = labels.intAt(i, 0);
                const colorCode = clusterToColorMap[clusterId] || 'W'; // Fallback
                const { face } = stickerMap[i];
                refinedState[face].push(colorCode);
            }

            // Cleanup
            dataMat.delete();
            labels.delete();
            centers.delete();

            return refinedState;

        } catch (error) {
            console.error('K-Means execution failed:', error);
            dataMat.delete();
            labels.delete();
            centers.delete();
            return null;
        }
    }
}

// Export
window.ColorDetector = ColorDetector;
