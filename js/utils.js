// Utility functions for the Rubik's Cube Solver

// Color constants
const CUBE_COLORS = {
    W: { name: 'White', hex: '#FFFFFF', rgb: [255, 255, 255] },
    Y: { name: 'Yellow', hex: '#FFFF00', rgb: [255, 255, 0] },
    R: { name: 'Red', hex: '#FF0000', rgb: [255, 0, 0] },
    O: { name: 'Orange', hex: '#FFA500', rgb: [255, 165, 0] },
    B: { name: 'Blue', hex: '#0000FF', rgb: [0, 0, 255] },
    G: { name: 'Green', hex: '#00FF00', rgb: [0, 255, 0] }
};

// Face names
const FACE_NAMES = {
    U: 'White (Top)',
    R: 'Red (Right)',
    F: 'Green (Front)',
    D: 'Yellow (Bottom)',
    L: 'Orange (Left)',
    B: 'Blue (Back)'
};

// Calculate Euclidean distance between two RGB colors
function colorDistance(rgb1, rgb2) {
    return Math.sqrt(
        Math.pow(rgb1[0] - rgb2[0], 2) +
        Math.pow(rgb1[1] - rgb2[1], 2) +
        Math.pow(rgb1[2] - rgb2[2], 2)
    );
}

// Find closest cube color to a given RGB value
function getClosestColor(rgb) {
    let minDistance = Infinity;
    let closestColor = null;

    for (const [key, color] of Object.entries(CUBE_COLORS)) {
        const distance = colorDistance(rgb, color.rgb);
        if (distance < minDistance) {
            minDistance = distance;
            closestColor = key;
        }
    }

    return closestColor;
}

// Validate cube state (basic checks)
function validateCubeState(cubeState) {
    const errors = [];
    
    // Check if all faces are present
    const faces = ['U', 'R', 'F', 'D', 'L', 'B'];
    for (const face of faces) {
        if (!cubeState[face] || cubeState[face].length !== 9) {
            errors.push(`Face ${face} is missing or incomplete`);
        }
    }

    if (errors.length > 0) {
        return { valid: false, errors };
    }

    // Count colors
    const colorCounts = {};
    for (const face of faces) {
        for (const color of cubeState[face]) {
            colorCounts[color] = (colorCounts[color] || 0) + 1;
        }
    }

    // Each color should appear exactly 9 times
    for (const [color, count] of Object.entries(colorCounts)) {
        if (count !== 9) {
            errors.push(`Color ${color} appears ${count} times (should be 9)`);
        }
    }

    // Check if all 6 colors are present
    if (Object.keys(colorCounts).length !== 6) {
        errors.push(`Invalid number of colors: ${Object.keys(colorCounts).length} (should be 6)`);
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

// Show error modal
function showError(message) {
    const modal = document.getElementById('error-modal');
    const errorMessage = document.getElementById('error-message');
    errorMessage.textContent = message;
    modal.classList.remove('hidden');
}

// Hide error modal
function hideError() {
    document.getElementById('error-modal').classList.add('hidden');
}

// Show status message
function showStatus(message, type = 'success') {
    const statusEl = document.getElementById('scan-status');
    statusEl.textContent = message;
    statusEl.className = `status-message ${type}`;
    statusEl.style.display = 'block';
}

// Hide status message
function hideStatus() {
    const statusEl = document.getElementById('scan-status');
    statusEl.style.display = 'none';
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Wait for OpenCV to load
let cvReady = false;
function onOpenCvReady() {
    cvReady = true;
    console.log('OpenCV.js is ready');
    const event = new CustomEvent('opencv-ready');
    document.dispatchEvent(event);
}

// Check if OpenCV is ready
function isCvReady() {
    // Check if the global cv object is defined and has core functionality (Mat)
    if (typeof cv !== 'undefined' && cv.Mat) {
        if (!cvReady) {
            cvReady = true;
            // Dispatch event for other listeners if needed
            const event = new CustomEvent('opencv-ready');
            document.dispatchEvent(event);
        }
        return true;
    }
    return false;
}

// Export functions
window.CubeUtils = {
    CUBE_COLORS,
    FACE_NAMES,
    colorDistance,
    getClosestColor,
    validateCubeState,
    showError,
    hideError,
    showStatus,
    hideStatus,
    debounce,
    onOpenCvReady,
    isCvReady
};
