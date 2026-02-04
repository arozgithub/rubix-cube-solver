# 🎲 Rubik's Cube Solver

A comprehensive web-based Rubik's Cube solver featuring computer vision scanning, 3D visualization, and animated step-by-step solutions.

![Rubik's Cube Solver](https://img.shields.io/badge/Rubik's%20Cube-Solver-blueviolet)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=three.js&logoColor=white)

## ✨ Features

### 📷 Computer Vision Scanning
- **Live Camera Input**: Scan cube faces in real-time using your device camera
- **Image Upload**: Upload photos of your cube for processing
- **Automatic Color Detection**: Uses OpenCV.js to detect and identify all 6 cube face colors
- **Manual Correction**: Click individual stickers to correct any misdetected colors
- **Progress Tracking**: Visual indicators show which faces have been scanned

### 🎨 3D Visualization
- **Interactive 3D Model**: Fully interactive cube built with Three.js
- **Mouse/Touch Controls**: Rotate and view the cube from any angle
- **Auto-Rotation**: Optional automatic rotation for better viewing
- **Real-time Updates**: Cube colors update as each face is scanned

### 🧩 Solving Algorithm
- **Intelligent Solver**: Implements Kociemba-inspired two-phase algorithm
- **Optimized Solutions**: Generates efficient solving sequences
- **Fallback Method**: Layer-by-layer approach for complex states

### 🎬 Animated Solution
- **Visual-Only Display**: No notation (R, U, F, etc.) - pure visual learning
- **Step-by-Step Animation**: Watch each move executed in smooth 3D
- **Playback Controls**:
  - ▶️ Play/Pause
  - ⏭️ Step Forward
  - ⏮️ Step Backward
  - 🔄 Restart
- **Speed Control**: Adjust animation speed from 0.5x to 3x
- **Face Highlighting**: Currently rotating face is highlighted during each move
- **Move Counter**: Track progress through the solution
- **Move Descriptions**: Human-readable descriptions of each rotation

### ⚠️ Error Handling & Validation
- **Scan Validation**: Ensures all 6 faces are properly scanned
- **Color Consistency**: Validates that each color appears exactly 9 times
- **Poor Lighting Detection**: Warns when lighting conditions are suboptimal
- **Retake Options**: Easy retake functionality for any face
- **Helpful Error Messages**: Clear guidance when issues occur

## 🚀 Getting Started

### Prerequisites
- Modern web browser with:
  - WebGL support (for 3D rendering)
  - Camera access (for scanning)
  - JavaScript enabled

### Installation

1. **Clone or download this repository**
   ```bash
   git clone <repository-url>
   cd rubix-cube-solver
   ```

2. **Open in a local server** (required for camera access)
   
   **Option A: Using Python**
   ```bash
   python -m http.server 8000
   ```
   
   **Option B: Using Node.js**
   ```bash
   npx http-server
   ```
   
   **Option C: Using VS Code**
   - Install "Live Server" extension
   - Right-click `index.html` → "Open with Live Server"

3. **Access the application**
   - Open browser to `http://localhost:8000` (or the port your server uses)

## 📖 How to Use

### Scanning Your Cube

1. **Start Scanning**
   - Click "📷 Use Camera" to use your device camera
   - Or click "📁 Upload Image" to use photos

2. **Scan Each Face**
   - Follow the on-screen guide showing which face to scan
   - Align the cube face within the green grid overlay
   - Click "Capture Face" when aligned

3. **Review & Correct**
   - Check the detected colors in the 3x3 grid
   - Click any cell to cycle through colors if correction needed
   - Click "Confirm Face" when satisfied
   - Click "Retake" to scan the face again

4. **Complete All 6 Faces**
   - Progress indicators show completed faces
   - Follow the order: White (Top) → Red (Right) → Green (Front) → Yellow (Bottom) → Orange (Left) → Blue (Back)

### Viewing the Solution

1. **Watch the Animation**
   - After scanning, the solution automatically computes
   - 3D cube appears showing the animated solution
   - Use playback controls to navigate through moves

2. **Control Playback**
   - **Play/Pause (▶️/⏸️)**: Start or pause the animation
   - **Step Forward (⏭️)**: Advance one move
   - **Step Backward (⏮️)**: Go back one move
   - **Restart (🔄)**: Return to the beginning
   - **Speed Slider**: Adjust animation speed

3. **Understand the Moves**
   - Watch the highlighted face rotate
   - Read the move description below the cube
   - Track progress with the move counter

## 🏗️ Project Structure

```
rubix-cube-solver/
├── index.html              # Main HTML structure
├── styles.css              # Application styling
├── js/
│   ├── app.js             # Main application controller
│   ├── utils.js           # Utility functions and constants
│   ├── colorDetection.js  # OpenCV color detection logic
│   ├── cubeScanner.js     # Camera/image scanning module
│   ├── cube3D.js          # Three.js 3D visualization
│   ├── rubikSolver.js     # Solving algorithm
│   └── solutionAnimator.js # Animation controller
└── README.md              # This file
```

## 🛠️ Technologies Used

- **HTML5**: Structure and semantic markup
- **CSS3**: Styling with Grid, Flexbox, and animations
- **Vanilla JavaScript**: Core application logic
- **Three.js**: 3D rendering and visualization
- **OpenCV.js**: Computer vision and color detection
- **MediaDevices API**: Camera access

## 🎯 Key Components

### ColorDetector
- Processes images using OpenCV
- Extracts 3x3 grid of sticker colors
- Adaptive color classification
- Validation and error detection

### CubeScanner
- Manages camera/file input
- Coordinates face scanning workflow
- Provides preview and correction interface
- Validates complete cube state

### Cube3D
- Creates and manages 3D cube model
- Handles user interaction (rotation, zoom)
- Updates colors from scan data
- Highlights faces during animation

### RubikSolver
- Implements solving algorithms
- Generates move sequences
- Validates cube states
- Provides human-readable move descriptions

### SolutionAnimator
- Animates cube rotations
- Manages playback controls
- Handles timing and easing
- Updates UI with move information

## 🔧 Configuration

### Color Thresholds
Edit `js/utils.js` to adjust color detection:
```javascript
const CUBE_COLORS = {
    W: { name: 'White', hex: '#FFFFFF', rgb: [255, 255, 255] },
    Y: { name: 'Yellow', hex: '#FFFF00', rgb: [255, 255, 0] },
    // ... modify colors as needed
};
```

### Animation Speed
Default settings in `js/solutionAnimator.js`:
```javascript
this.animationSpeed = 1;           // Default: 1x
this.baseAnimationDuration = 600;  // ms per move
```

## 📱 Browser Compatibility

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome | ✅ Full | Recommended |
| Firefox | ✅ Full | Recommended |
| Safari | ✅ Full | iOS 11+ |
| Edge | ✅ Full | Chromium-based |
| Opera | ✅ Full | - |

## 🐛 Troubleshooting

### Camera Not Working
- Check browser permissions
- Ensure HTTPS or localhost
- Try a different browser
- Use image upload instead

### Colors Not Detected
- Improve lighting conditions
- Hold camera steady
- Ensure cube fills the grid
- Use manual color correction

### Solution Not Playing
- Check browser console for errors
- Refresh the page
- Ensure WebGL is enabled
- Try a different browser

## 🎓 Tips for Best Results

1. **Good Lighting**: Use bright, even lighting without harsh shadows
2. **Steady Camera**: Hold camera still when capturing
3. **Clean Stickers**: Ensure cube stickers are clean and not worn
4. **Grid Alignment**: Carefully align cube with the overlay grid
5. **Manual Check**: Always review detected colors before confirming
6. **Consistent Angle**: Try to scan all faces from similar distance/angle

## 🚧 Future Enhancements

- [ ] Save/load cube states
- [ ] Multiple solving algorithms
- [ ] Solution optimization comparison
- [ ] Export solution as video
- [ ] Pattern library
- [ ] Virtual cube scrambler
- [ ] Tutorial mode
- [ ] Mobile app version
- [ ] Advanced color calibration
- [ ] Multi-language support

## 📄 License

This project is open source and available for educational purposes.

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests
- Improve documentation

## 📧 Support

If you encounter issues:
1. Check the Troubleshooting section
2. Review browser console for errors
3. Ensure all prerequisites are met
4. Open an issue with details

## 🙏 Acknowledgments

- **Three.js** - 3D graphics library
- **OpenCV.js** - Computer vision library
- **Rubik's Cube Community** - Solving algorithms and methods

---

**Made with ❤️ for Rubik's Cube enthusiasts**

Enjoy solving! 🎲✨
