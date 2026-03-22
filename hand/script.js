const videoElement = document.querySelector(".input_video");
const canvasElement = document.querySelector(".output_canvas");
const canvasCtx = canvasElement.getContext("2d");

let mode = "draw";
let prevX = 0;
let prevY = 0;
let color = "blue";

// drawing layer
let drawingCanvas = document.createElement("canvas");
drawingCanvas.width = canvasElement.width;
drawingCanvas.height = canvasElement.height;
let drawCtx = drawingCanvas.getContext("2d");

function setMode(m) {
    mode = m;
}

function setColor(c) {
    color = c;
}

function clearCanvas() {
    drawCtx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
}

function countFingers(landmarks) {

    let fingers = [];

    fingers[0] = landmarks[4].x < landmarks[3].x ? 1 : 0;
    fingers[1] = landmarks[8].y < landmarks[6].y ? 1 : 0;
    fingers[2] = landmarks[12].y < landmarks[10].y ? 1 : 0;
    fingers[3] = landmarks[16].y < landmarks[14].y ? 1 : 0;
    fingers[4] = landmarks[20].y < landmarks[18].y ? 1 : 0;

    return fingers;
}

function distance(a, b) {
    return Math.sqrt(
        Math.pow(a.x - b.x, 2) +
        Math.pow(a.y - b.y, 2)
    );
}

function onResults(results) {

    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    // camera image
    canvasCtx.drawImage(
        results.image,
        0,
        0,
        canvasElement.width,
        canvasElement.height
    );

    if (results.multiHandLandmarks) {

        for (const landmarks of results.multiHandLandmarks) {

            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS,
                { color: "lime", lineWidth: 3 });

            drawLandmarks(canvasCtx, landmarks,
                { color: "red", lineWidth: 2 });

            let fingers = countFingers(landmarks);
            let total = fingers.reduce((a, b) => a + b, 0);

            let x = landmarks[8].x * canvasElement.width;
            let y = landmarks[8].y * canvasElement.height;

            let thumb = landmarks[4];
            let index = landmarks[8];
            let dist = distance(thumb, index);

            canvasCtx.font = "25px Arial";
            canvasCtx.fillStyle = "yellow";
            canvasCtx.fillText("Mode: " + mode, 10, 40);
            canvasCtx.fillText("Fingers: " + total, 10, 70);

            // ---------------- DRAW MODE ----------------

            if (mode === "draw") {

                // 1 finger = draw
                if (total === 1 && fingers[1] === 1) {

                    drawCtx.beginPath();
                    drawCtx.moveTo(prevX, prevY);
                    drawCtx.lineTo(x, y);
                    drawCtx.strokeStyle = color;
                    drawCtx.lineWidth = 5;
                    drawCtx.stroke();
                }

                // 2 finger = eraser
                if (total === 2) {

                    drawCtx.clearRect(x - 20, y - 20, 40, 40);
                }

                // 5 finger = clear
                if (total === 5) {
                    clearCanvas();
                }
            }

            // ---------------- MOUSE MODE ----------------

            if (mode === "mouse") {

                canvasCtx.fillText("Mouse X: " + Math.floor(x), 10, 110);
                canvasCtx.fillText("Mouse Y: " + Math.floor(y), 10, 140);
            }

            // ---------------- VOLUME MODE ----------------

            if (mode === "volume") {

                let volume = Math.floor(dist * 200);

                canvasCtx.fillText("Volume: " + volume, 10, 110);

                canvasCtx.fillRect(10, 130, volume, 20);
            }

            // ---------------- GESTURE MODE ----------------

            if (mode === "gesture") {

                let gesture = "";

                if (total === 1) gesture = "Play";
                if (total === 2) gesture = "Pause";
                if (total === 3) gesture = "Next";
                if (total === 4) gesture = "Previous";
                if (total === 5) gesture = "Stop";

                canvasCtx.fillText("Gesture: " + gesture, 10, 110);
            }

            prevX = x;
            prevY = y;
        }
    }

    // drawing overlay
    canvasCtx.drawImage(drawingCanvas, 0, 0);
}

// mediapipe setup

const hands = new Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

hands.onResults(onResults);

const camera = new Camera(videoElement, {
    onFrame: async () => {
        await hands.send({ image: videoElement });
    },
    width: 640,
    height: 480
});

camera.start();