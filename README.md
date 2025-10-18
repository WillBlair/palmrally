# Palm Rally

A hand-tracking Pong game built with HTML5 Canvas, MediaPipe, and Web Audio API. Control your paddle using hand gestures captured through your webcam.

## Features

- **Hand Tracking**: Use MediaPipe to track your hand movements and control the paddle
- **3D Perspective**: AI paddle scales with depth for realistic 3D perspective
- **Multiple Difficulty Levels**: Easy, Medium, and Hard AI opponents
- **Audio System**: Background music and sound effects with volume control
- **Game Controls**: Pause, resume, and restart functionality
- **Responsive Design**: Clean, modern interface with camera preview

## How to Play

1. **Start the Game**: Click "Start" on the intro screen
2. **Allow Camera Access**: Grant permission for webcam access when prompted
3. **Control the Paddle**: Move your hand left and right to control the bottom paddle
4. **Score Points**: Hit the ball past the AI opponent to score
5. **Adjust Difficulty**: Use the Easy/Medium/Hard buttons to change AI difficulty
6. **Audio Controls**: Toggle music and sound effects, adjust volume

## Technical Details

- **Hand Tracking**: MediaPipe Hands for real-time hand landmark detection
- **Game Engine**: Custom JavaScript game loop with collision detection
- **Audio**: Web Audio API for dynamic sound generation and music playback
- **Graphics**: HTML5 Canvas with perspective-based rendering
- **AI**: Adaptive AI with configurable speed and reaction ranges

## Setup Instructions

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/yourusername/palmrally.git
   cd palmrally
   ```

2. **Open in Browser**:
   - Simply open `index.html` in a modern web browser
   - Or serve it using a local web server:
     ```bash
     # Using Python
     python -m http.server 8000
     
     # Using Node.js
     npx serve .
     ```

3. **Requirements**:
   - Modern web browser with WebRTC support
   - Webcam/camera access
   - HTTPS connection (required for camera access in production)

## Game Mechanics

- **Ball Physics**: Ball speed increases with each paddle hit (up to a maximum)
- **AI Behavior**: AI reacts to ball position with configurable speed and accuracy
- **Collision Detection**: Precise ball-paddle collision with angle-based bouncing
- **Perspective Rendering**: AI paddle scales based on depth for 3D effect

## Browser Compatibility

- Chrome/Chromium (recommended)
- Firefox
- Safari
- Edge

## Development

The game is built with vanilla JavaScript and doesn't require any build tools or dependencies. All external libraries are loaded via CDN.

## License

This project is open source and available under the MIT License.

## Author

- **Will Blair** - Initial development

## Acknowledgments

- MediaPipe team for the excellent hand tracking library
- Web Audio API for dynamic sound generation
- HTML5 Canvas for game rendering
