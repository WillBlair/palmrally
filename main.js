// Main JavaScript file for the Hand Tracking Pong game

const videoElement = document.getElementById('webcam');
const gameCanvas = document.getElementById('gameCanvas');
const gameCtx = gameCanvas.getContext('2d');
const cameraCanvas = document.getElementById('cameraCanvas');
const cameraCtx = cameraCanvas.getContext('2d');

// Difficulty buttons
const easyBtn = document.getElementById('easyBtn');
const mediumBtn = document.getElementById('mediumBtn');
const hardBtn = document.getElementById('hardBtn');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');
const musicBtn = document.getElementById('musicBtn');
const sfxBtn = document.getElementById('sfxBtn');
const volumeSlider = document.getElementById('volumeSlider');
const backgroundMusic = document.getElementById('backgroundMusic');
const startBtn = document.getElementById('startBtn');
const introOverlay = document.getElementById('introOverlay');
const instructionsOverlay = document.getElementById('instructionsOverlay');
const cameraErrorOverlay = document.getElementById('cameraErrorOverlay');
const playBtn = document.getElementById('playBtn');
const retryCameraBtn = document.getElementById('retryCameraBtn');

// --- Helper Functions ---
const perspectiveFactor = (y) => (0.2 + 0.8 * (y / gameCanvas.height));


// --- Audio Setup ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const masterGainNode = audioCtx.createGain();
masterGainNode.connect(audioCtx.destination);
masterGainNode.gain.value = 0.5; // Default volume

const musicSource = audioCtx.createMediaElementSource(backgroundMusic);
musicSource.connect(masterGainNode);

let isSfxOn = true;

function playSound(type) {
    if (!audioCtx || !isSfxOn) return;

    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    gainNode.connect(masterGainNode);
    oscillator.connect(gainNode);

    switch (type) {
        case 'paddle':
            oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
            gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
            break;
        case 'wall':
            oscillator.frequency.setValueAtTime(100, audioCtx.currentTime);
            gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
            break;
        case 'score':
            oscillator.frequency.setValueAtTime(250, audioCtx.currentTime);
            gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
            break;
    }

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
}
// --- End Audio Setup ---


// Game state
let aiSpeed = 0.24420825; // Default to Medium
let aiReactionRange = 28; // Default reaction range
let isPaused = false;
let isCountdownActive = false;
let countdownEndAt = 0; // ms timestamp for countdown end
let countdownSeconds = 0; // 3..1 display
let storedBallSpeedX = 0;
let storedBallSpeedY = 0;

// Game objects
const player = { x: 0, y: 0, width: 100, height: 20, score: 0, targetX: 0 };
const ai = { x: 0, y: 0, width: 168, height: 20, score: 0, display: {}, reactionOffset: 0 };
const ball = { x: 0, y: 0, radius: 10, speedX: 5, speedY: 5, isMoving: true };
let cameraStream = null;
let videoProcessId = null;

function initializeGame() {
    gameCanvas.width = 800;
    gameCanvas.height = 600;

    cameraCanvas.width = 320;
    cameraCanvas.height = 240;

    player.x = gameCanvas.width / 2 - player.width / 2;
    player.y = gameCanvas.height - player.height - 10; // Restore vertical position
    player.targetX = player.x;

    ai.x = gameCanvas.width / 2 - ai.width / 2;
    ai.y = 10;

    ball.x = gameCanvas.width / 2;
    ball.y = gameCanvas.height / 2;
}

function resetBall(isRestart = false) {
    ball.isMoving = false;
    let serveDirection;

    if (!isRestart) playSound('score');

    if (isRestart) {
        serveDirection = Math.random() > 0.5 ? 1 : -1;
    } else {
        serveDirection = Math.sign(ball.speedY);
    }

    // Set a new random reaction offset for the AI
    ai.reactionOffset = (Math.random() - 0.5) * aiReactionRange;

    setTimeout(() => {
        ball.x = gameCanvas.width / 2;
        ball.y = gameCanvas.height / 2;

        ball.speedX = 0;
        ball.speedY = INITIAL_BALL_SPEED * serveDirection;
        ball.isMoving = true;
    }, 2000); // 2-second delay
}


function drawRect(x, y, w, h, color) {
    gameCtx.fillStyle = color;
    gameCtx.fillRect(x, y, w, h);
}

function drawCircle(x, y, r, color) {
    gameCtx.fillStyle = color;
    gameCtx.beginPath();
    gameCtx.arc(x, y, r, 0, Math.PI * 2, false);
    gameCtx.closePath();
    gameCtx.fill();
}

function drawText(text, x, y, color) {
    gameCtx.fillStyle = color;
    gameCtx.font = "32px sans-serif";
    gameCtx.fillText(text, x, y);
}

function startCountdown(seconds, onDone) {
    const wasMoving = ball.isMoving;
    if (wasMoving) {
        storedBallSpeedX = ball.speedX;
        storedBallSpeedY = ball.speedY;
    }
    ball.isMoving = false; // freeze gameplay
    isCountdownActive = true;
    countdownSeconds = seconds;
    countdownEndAt = performance.now() + seconds * 1000;

    const tick = () => {
        if (!isCountdownActive) return;
        const remainingMs = Math.max(0, countdownEndAt - performance.now());
        const next = Math.ceil(remainingMs / 1000);
        if (next !== countdownSeconds) countdownSeconds = next;
        if (remainingMs <= 0) {
            isCountdownActive = false;
            if (wasMoving) {
                ball.speedX = storedBallSpeedX;
                ball.speedY = storedBallSpeedY;
                ball.isMoving = true;
            }
            if (onDone) onDone();
            return;
        }
        setTimeout(tick, 60);
    };
    tick();
}

function drawCountdownOverlay() {
    if (!isCountdownActive) return;
    // Dim the scene
    gameCtx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    gameCtx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);

    // "Get Ready"
    gameCtx.fillStyle = '#FFFFFF';
    gameCtx.font = '28px sans-serif';
    gameCtx.fillText('Get Ready', gameCanvas.width / 2 - 70, gameCanvas.height / 2 - 40);

    // Big countdown number
    gameCtx.font = '72px sans-serif';
    gameCtx.fillText(String(Math.max(1, countdownSeconds)), gameCanvas.width / 2 - 18, gameCanvas.height / 2 + 20);
}

function update() {
    if (!isPaused) {
        // Smooth player paddle movement
        player.x += (player.targetX - player.x) * 0.2;
    }

    // Freeze gameplay updates during countdown but keep paddle smoothing active
    if (isCountdownActive) return;

    if (!ball.isMoving || isPaused) return;

    // --- AI Perspective Calculations for this frame ---
    const aiPerspective = perspectiveFactor(ai.y + ai.height / 2);
    ai.display.width = ai.width * aiPerspective;
    ai.display.height = ai.height * aiPerspective;
    ai.display.x = ai.x + (ai.width - ai.display.width) / 2;
    // ---



    // Move ball
    ball.x += ball.speedX;
    ball.y += ball.speedY;

    // Ball collision with top/bottom walls (scoring)
    if (ball.y + ball.radius > gameCanvas.height) {
        ai.score++;
        resetBall();
    } else if (ball.y - ball.radius < 0) {
        player.score++;
        resetBall();
    }

    // Ball collision with left/right walls
    if (ball.x + ball.radius > gameCanvas.width || ball.x - ball.radius < 0) {
        ball.speedX = -ball.speedX;
        playSound('wall');
    }

    // Ball collision with paddles
    let selectedPlayer = (ball.y < gameCanvas.height / 2) ? ai : player;
    let paddleForCollision;

    if (selectedPlayer === player) {
        paddleForCollision = player;
    } else { // AI paddle uses scaled display properties
        paddleForCollision = {
            x: ai.display.x,
            y: ai.y,
            width: ai.display.width,
            height: ai.display.height
        };
    }

    if (collision(ball, paddleForCollision)) {
        let collidePoint = (ball.x - (paddleForCollision.x + paddleForCollision.width / 2));
        collidePoint = collidePoint / (paddleForCollision.width / 2);

        let angleRad = PADDLE_BOUNCE_ANGLE * collidePoint;
        let direction = (selectedPlayer === ai) ? 1 : -1;

        // --- New Speed Calculation ---
        let currentSpeed = Math.sqrt(ball.speedX ** 2 + ball.speedY ** 2);

        // Increase speed by a percentage on each paddle hit
        currentSpeed *= PADDLE_SPEED_INCREASE;

        // Cap the maximum ball speed
        if (currentSpeed > MAX_BALL_SPEED) {
            currentSpeed = MAX_BALL_SPEED;
        }

        // Apply the new speed to the calculated angle
        ball.speedX = currentSpeed * Math.sin(angleRad);
        ball.speedY = direction * currentSpeed * Math.cos(angleRad);

        playSound('paddle');
    }

    // AI movement with reaction offset
    let targetPos = ball.x + ai.reactionOffset - ai.width / 2;
    ai.x += (targetPos - ai.x) * aiSpeed;
}

function collision(b, p) {
    p.top = p.y;
    p.bottom = p.y + p.height;
    p.left = p.x;
    p.right = p.x + p.width;

    b.top = b.y - b.radius;
    b.bottom = b.y + b.radius;
    b.left = b.x - b.radius;
    b.right = b.x + b.radius;

    return p.left < b.right && p.top < b.bottom && p.right > b.left && p.bottom > b.top;
}

function drawCourt() {
    gameCtx.strokeStyle = '#FFFFFF';
    gameCtx.lineWidth = 2;

    // Dashed center line (net)
    gameCtx.beginPath();
    gameCtx.setLineDash([10, 15]);
    gameCtx.moveTo(0, gameCanvas.height / 2);
    gameCtx.lineTo(gameCanvas.width, gameCanvas.height / 2);
    gameCtx.stroke();
    gameCtx.setLineDash([]); // Reset to solid line

    // Perspective lines
    gameCtx.beginPath();
    gameCtx.moveTo(0, gameCanvas.height);
    gameCtx.lineTo(gameCanvas.width * 0.25, 0);
    gameCtx.stroke();

    gameCtx.beginPath();
    gameCtx.moveTo(gameCanvas.width, gameCanvas.height);
    gameCtx.lineTo(gameCanvas.width * 0.75, 0);
    gameCtx.stroke();
}

function gameLoop() {
    update();

    // Clear the canvas
    drawRect(0, 0, gameCanvas.width, gameCanvas.height, '#121212');

    drawCourt();

    // Scale ball based on depth
    const ballRadius = ball.radius * perspectiveFactor(ball.y);

    // Draw paddles and ball
    drawRect(player.x, player.y, player.width, player.height, '#FFFFFF');
    drawRect(ai.display.x, ai.y, ai.display.width, ai.display.height, '#FFFFFF');
    drawCircle(ball.x, ball.y, ballRadius, '#FFFFFF');

    // Draw scores
    drawText(ai.score.toString(), 20, gameCanvas.height / 2 - 20, '#FFFFFF');
    drawText(player.score.toString(), 20, gameCanvas.height / 2 + 50, '#FFFFFF');

    if (isPaused) {
        drawText("Paused", gameCanvas.width / 2 - 60, gameCanvas.height / 2, '#FFFFFF');
    }

    // Render countdown overlay when active
    drawCountdownOverlay();

    requestAnimationFrame(gameLoop);
}

function updateSelectedButton(selectedBtn) {
    [easyBtn, mediumBtn, hardBtn].forEach(btn => btn.classList.remove('selected'));
    selectedBtn.classList.add('selected');
}

// Difficulty selection
easyBtn.addEventListener('click', () => {
    aiSpeed = 0.0675675;
    aiReactionRange = 40;
    updateSelectedButton(easyBtn);
});
mediumBtn.addEventListener('click', () => {
    aiSpeed = 0.24420825;
    aiReactionRange = 28;
    updateSelectedButton(mediumBtn);
});
hardBtn.addEventListener('click', () => {
    aiSpeed = 0.388513125;
    aiReactionRange = 14;
    updateSelectedButton(hardBtn);
});

// Pause functionality
pauseBtn.addEventListener('click', () => {
    if (isPaused) {
        // Resuming: unpause and gate gameplay with countdown
        isPaused = false;
        pauseBtn.textContent = "Pause";
        startCountdown(3);
    } else {
        // Pausing: stop gameplay updates
        isPaused = true;
        pauseBtn.textContent = "Resume";
    }
});

// Restart functionality
restartBtn.addEventListener('click', () => {
    player.score = 0;
    ai.score = 0;
    resetBall(true);
});

// --- Audio Controls ---
musicBtn.addEventListener('click', () => {
    // Resume AudioContext on user interaction
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    // Check if audio file is available
    if (backgroundMusic.src) {
        if (backgroundMusic.paused) {
            backgroundMusic.play().catch(() => {
                console.log('Audio playback failed - no audio file available');
                musicBtn.textContent = "Music: Unavailable";
            });
            musicBtn.textContent = "Music: On";
        } else {
            backgroundMusic.pause();
            musicBtn.textContent = "Music: Off";
        }
    } else {
        musicBtn.textContent = "Music: No File";
    }
});

sfxBtn.addEventListener('click', () => {
    isSfxOn = !isSfxOn;
    sfxBtn.textContent = isSfxOn ? "SFX: On" : "SFX: Off";
});

volumeSlider.addEventListener('input', (e) => {
    masterGainNode.gain.value = e.target.value;
});


function onResults(results) {
    // Update camera view
    cameraCtx.save();
    cameraCtx.clearRect(0, 0, cameraCanvas.width, cameraCanvas.height);
    cameraCtx.drawImage(results.image, 0, 0, cameraCanvas.width, cameraCanvas.height);

    if (results.multiHandLandmarks) {
        for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(cameraCtx, landmarks, HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 5 });
            drawLandmarks(cameraCtx, landmarks, { color: '#FF0000', lineWidth: 2 });
        }
    }
    cameraCtx.restore();

    // Control paddle
    if (isPaused) return;

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        const wristX = landmarks[0].x;

        // Invert the x-coordinate to match the mirrored video feed
        const normX = 1 - wristX;

        // Increase sensitivity by 110%
        const sensitivity = 2.415;

        // Center the normalized value, apply sensitivity, then re-center and scale
        const sensitiveNormX = 0.5 + (normX - 0.5) * sensitivity;
        const newX = sensitiveNormX * (gameCanvas.width - player.width);

        // Clamp the paddle position and set target for smoothing
        player.targetX = Math.max(0, Math.min(newX, gameCanvas.width - player.width));
    }
}

const hands = new Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

// Game Constants
const INITIAL_BALL_SPEED = 9;
const MAX_BALL_SPEED = 18;
const PADDLE_SPEED_INCREASE = 1.05; // 5% speed increase on each paddle hit
const PADDLE_BOUNCE_ANGLE = Math.PI / 4; // 45 degrees

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
});

hands.onResults(onResults);

// Replaced Camera class with manual getUserMedia to handle permissions better
async function startCamera() {
    // Ensure any previous stream is fully stopped before starting a new one
    stopCamera();

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: 640,
                height: 480
            }
        });
        cameraStream = stream; // Store for cleanup
        videoElement.srcObject = stream;
        await videoElement.play();

        // Start processing loop
        async function processVideo() {
            if (videoElement.paused || videoElement.ended) return;
            await hands.send({ image: videoElement });
            videoProcessId = requestAnimationFrame(processVideo);
        }
        processVideo();
        return true;
    } catch (err) {
        console.error("Camera permission error:", err);
        return false;
    }
}

async function startFromIntro(isRetry = false) {
    // Unlock audio context on user gesture
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    // Try to start camera
    const cameraSuccess = await startCamera();

    if (!cameraSuccess) {
        // Show error overlay if camera failed
        if (instructionsOverlay) instructionsOverlay.style.display = 'none';
        if (cameraErrorOverlay) {
            cameraErrorOverlay.style.display = 'flex';

            // If this was a retry that failed, emphasize the help text
            const helpText = cameraErrorOverlay.querySelector('p:last-child');
            if (isRetry && helpText) {
                helpText.style.color = '#ff4444';
                helpText.style.fontWeight = 'bold';
                helpText.innerHTML = "⚠️ ACCESS BLOCKED<br>Click the 🔒 or 📷 icon in your address bar to reset permissions, then reload.";
            }

            // Reset button text
            if (retryCameraBtn) retryCameraBtn.textContent = "TRY AGAIN";
        }
        return;
    }

    // Hide error overlay if successful
    if (cameraErrorOverlay) cameraErrorOverlay.style.display = 'none';

    // Initialize scene and set default difficulty visual
    initializeGame();
    updateSelectedButton(mediumBtn);

    // Show 3-2-1 countdown and then resume gameplay
    startCountdown(3);

    // Start the render loop
    gameLoop();
}

if (startBtn && introOverlay && instructionsOverlay && playBtn) {
    startBtn.addEventListener('click', () => {
        introOverlay.style.display = 'none';
        instructionsOverlay.style.display = 'flex';
    });

    playBtn.addEventListener('click', () => {
        instructionsOverlay.style.display = 'none';
        startFromIntro();
    });

    if (retryCameraBtn && cameraErrorOverlay) {
        retryCameraBtn.addEventListener('click', () => {
            // Show loading state
            retryCameraBtn.textContent = "REQUESTING...";

            // Attempt to start game (which tries camera)
            // We don't hide the overlay immediately anymore
            startFromIntro(true);
        });
    }
}

// --- Camera Cleanup ---

function stopCamera() {
    // 1. Stop the animation loop if it's running
    if (videoProcessId) {
        cancelAnimationFrame(videoProcessId);
        videoProcessId = null;
    }

    // 2. Pause the video element to release hardware lock
    if (videoElement) {
        videoElement.pause();
        videoElement.srcObject = null;
    }

    // 3. Stop all media tracks explicitly
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => {
            track.stop();
        });
        cameraStream = null;
    }

    // 4. Close MediaPipe Hands instance to free resources
    if (hands) {
        try {
            hands.close();
        } catch (e) { console.error(e); }
    }
}

// Ensure camera turns off when tab/window is closed
window.addEventListener('beforeunload', stopCamera);
window.addEventListener('pagehide', stopCamera); // For mobile/safari compatibility
