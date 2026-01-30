const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game Constants
const GRAVITY = 0.25; // Even floatier
const LIFT = -7; // Adjusted for new gravity
const PIPE_SPEED = 2; 
const PIPE_SPAWN_RATE = 150; 
const POPULATION_SIZE = 50;

let birds = [];
let savedBirds = [];
let pipes = [];
let frameCount = 0;
let generation = 1;
let highScore = 0;
let speedMultiplier = 1;
let gameMode = 'AI'; // 'AI' or 'HUMAN'
let humanBird = null;
let humanScore = 0;
let humanBest = 0;
let isGameOver = false;
let animationId;

const birdImg = new Image();
// Yellow Bird (Base64)
birdImg.onload = () => {
    // Force redraw when image loads if loop isn't running or just to be safe
    // But main loop handles drawing.
};
birdImg.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACIAAAAYCAYAAAC89c58AAAAAXNSR0IArs4c6QAAAHZJREFUSEtjZKAxYKSx+QwjBwjvJ83y////M/z//x9F83+iDQAFGUEGg2h094DshjH+/v3LgKyRkJAQshxIHB0DCRbC6O4B2Q1j4MgB2Q1j4MgB2Q1j4MgB2Q1j4MgB2Q1j4MgB2Q1j4MgB2Q1j4MgBAEanHhF0SCkCAAAAAElFTkSuQmCC';

// ... (Rest of code)

// Ensure everything is ready before starting
window.onload = () => {
    setup();
};

// Start
// setup() is called by window.onload defined at the top

// Classes
class Bird {
    constructor(brain) {
        this.y = canvas.height / 2;
        this.x = 60;
        this.velocity = 0;
        this.width = 34; // Actual image width
        this.height = 24; // Actual image height
        
        this.score = 0;
        this.fitness = 0;

        if (brain) {
            this.brain = brain.copy();
        } else {
            // Inputs: y, velocity, pipe.x, pipe.top, pipe.bottom
            this.brain = new NeuralNetwork(5, 8, 1);
        }
    }
    
    // ... think, up, update methods remain the same ...

    think(pipes) {
        // Find closest pipe
        let closest = null;
        let closestD = Infinity;
        for (let i = 0; i < pipes.length; i++) {
            let d = (pipes[i].x + pipes[i].width) - this.x;
            if (d > 0 && d < closestD) {
                closest = pipes[i];
                closestD = d;
            }
        }

        if (closest != null) {
            let inputs = [];
            inputs[0] = this.y / canvas.height;
            inputs[1] = this.velocity / 10; // Normalize roughly
            inputs[2] = closest.x / canvas.width;
            inputs[3] = closest.top / canvas.height;
            inputs[4] = closest.bottom / canvas.height;

            let output = this.brain.predict(inputs);
            if (output[0] > 0.5) {
                this.up();
            }
        }
    }

    up() {
        this.velocity = LIFT;
    }

    update() {
        this.velocity += GRAVITY;
        this.y += this.velocity;
        // Score is updated when passing pipes now
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Calculate rotation based on velocity
        let rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, (this.velocity * 0.1)));
        ctx.rotate(rotation);

        if (birdImg.complete && birdImg.naturalWidth > 0) {
             ctx.drawImage(birdImg, -this.width/2, -this.height/2, this.width, this.height);
        } else {
            // Fallback: Draw procedural sprite
            drawBirdSprite(ctx, 0, 0, this.width, this.height);
        }
        
        ctx.restore();
    }
}

const bgImg = new Image();
// Background Day (Base64 placeholder - using a simple gradient or color for now to save space, or a small pattern)
// Actually, let's use a nice CSS-like color for BG if image fails, but here is a small base64 placeholder for sky/city
// For reliability, I'll fallback to colors if these fail, but let's try to set them.
// Since real base64 is too long, I will use a simple colored rectangle generation or just fallback to color drawing which is safer.
// But user wants visual improvement. Let's use simple shapes drawing for pipes/bg if images are not essential, 
// OR I will revert to drawing logic that looks good.

// BETTER APPROACH: Draw "Pixel Art" using Canvas API directly instead of loading external images.
// This guarantees it works 100% offline without large Base64 strings.

// Let's reimplement drawing functions to draw "sprites" using fillRects.

// --- Bird Sprite (Yellow with eye and wing) ---
function drawBirdSprite(ctx, x, y, w, h) {
    // Body (Rounder)
    ctx.fillStyle = '#f1c40f'; // Yellow
    ctx.beginPath();
    ctx.ellipse(0, 0, w/2, h/2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Eye (Bigger and cuter)
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(w/4, -h/4, h/3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(w/4 + 2, -h/4, h/8, 0, Math.PI * 2);
    ctx.fill();
    
    // Beak (Rounder)
    ctx.fillStyle = '#e67e22'; // Orange
    ctx.beginPath();
    ctx.ellipse(w/3, h/4, w/4, h/6, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Wing (Flapping)
    ctx.fillStyle = '#f39c12'; // Darker Yellow
    ctx.beginPath();
    ctx.ellipse(-w/4, h/4, w/3, h/5, -0.2, 0, Math.PI * 2);
    ctx.fill();
}

// --- Pipe Sprite (Green with border) ---
function drawPipeSprite(ctx, x, y, w, h, isTop) {
    ctx.fillStyle = '#2ecc71'; // Green
    ctx.fillRect(x, y, w, h);
    
    // Cap
    ctx.fillStyle = '#27ae60'; // Darker Green Border
    ctx.fillRect(x, y, 4, h); // Left highlight
    ctx.fillRect(x + w - 4, y, 4, h); // Right shadow
    
    // Pipe Cap (Top or Bottom end)
    ctx.fillStyle = '#2ecc71';
    let capH = 24;
    let capW = w + 4;
    let capX = x - 2;
    let capY = isTop ? y + h - capH : y;
    
    ctx.fillRect(capX, capY, capW, capH);
    ctx.strokeStyle = '#27ae60';
    ctx.lineWidth = 2;
    ctx.strokeRect(capX, capY, capW, capH);
}

// --- Background (Cityscape) ---
function drawBackground(ctx, w, h) {
    // Sky
    ctx.fillStyle = '#70c5ce';
    ctx.fillRect(0, 0, w, h);
    
    // Clouds
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(100, 100, 30, 0, Math.PI * 2);
    ctx.arc(140, 100, 40, 0, Math.PI * 2);
    ctx.arc(180, 100, 30, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(300, 200, 30, 0, Math.PI * 2);
    ctx.arc(340, 200, 40, 0, Math.PI * 2);
    ctx.fill();
    
    // City Skyline (Silhouette)
    ctx.fillStyle = '#a3e4a8'; // Light green buildings
    ctx.fillRect(0, h - 150, w, 150);
    
    ctx.fillStyle = '#85d68b'; // Darker buildings
    for(let i=0; i<w; i+=50) {
        let bh = Math.random() * 50 + 50;
        ctx.fillRect(i, h - bh - 20, 40, bh);
    }
    
    // Ground
    ctx.fillStyle = '#ded895';
    ctx.fillRect(0, h - 20, w, 20);
    ctx.fillStyle = '#73bf2e';
    ctx.fillRect(0, h - 25, w, 5);
}

class Pipe {
    constructor() {
        this.gap = 200; // HUGE gap for easiest gameplay
        this.top = Math.random() * (canvas.height / 2);
        this.bottom = canvas.height - (this.top + this.gap);
        this.x = canvas.width;
        this.width = 52; // Pipe image width
    }

    update() {
        this.x -= PIPE_SPEED;
    }

    draw() {
        // Fallback: Draw procedural sprite
        drawPipeSprite(ctx, this.x, 0, this.width, this.top, true); // Top Pipe
        drawPipeSprite(ctx, this.x, canvas.height - this.bottom, this.width, this.bottom, false); // Bottom Pipe
    }

    offscreen() {
        return this.x < -this.width;
    }

    hits(bird) {
        // Hitbox adjustments (Make it lenient)
        const margin = 5; // Pixels to shrink hitbox by
        
        if (bird.y < this.top + margin || bird.y > canvas.height - this.bottom - margin) {
            if (bird.x + bird.width/2 - margin > this.x && bird.x - bird.width/2 + margin < this.x + this.width) {
                return true;
            }
        }
        return false;
    }
}

// Genetic Algorithm
function nextGeneration() {
    calculateFitness();
    
    // Sort by fitness
    savedBirds.sort((a, b) => b.fitness - a.fitness);
    
    // Update high score
    if (savedBirds.length > 0 && savedBirds[0].score > highScore) {
        highScore = savedBirds[0].score;
    }
    
    // Create new population
    birds = [];
    
    // Elitism: Keep best one unchanged
    if (savedBirds.length > 0) {
        let bestBird = new Bird(savedBirds[0].brain);
        birds.push(bestBird);
    }

    // Fill the rest
    while (birds.length < POPULATION_SIZE) {
        let parent = pickOne();
        let child = new Bird(parent.brain);
        child.brain.mutate(0.1); // Mutation rate 10%
        birds.push(child);
    }
    
    savedBirds = [];
    generation++;
    pipes = [];
    frameCount = 0;
}

function pickOne() {
    let index = 0;
    let r = Math.random();
    
    while (r > 0) {
        r = r - savedBirds[index].fitness;
        index++;
    }
    index--;
    return savedBirds[index];
}

function calculateFitness() {
    let sum = 0;
    for (let bird of savedBirds) {
        sum += bird.score;
    }
    for (let bird of savedBirds) {
        bird.fitness = bird.score / sum;
    }
}


let gameStarted = false;

// Main Loop
function setup() {
    // Stop any existing loop first
    if (animationId) cancelAnimationFrame(animationId);
    
    // Reset AI variables
    birds = [];
    savedBirds = [];
    pipes = [];
    frameCount = 0;
    generation = 1;
    highScore = 0;
    gameStarted = false;

    // Load brain logic ... (unchanged)
    const savedBrainJSON = localStorage.getItem('bestBird');
    let bestBrain = null;
    if (savedBrainJSON) {
        try {
            const brainData = JSON.parse(savedBrainJSON);
            const tempNN = new NeuralNetwork(5, 8, 1);
            Object.assign(tempNN, brainData);
            tempNN.weightsIH = Float32Array.from(Object.values(brainData.weightsIH));
            tempNN.biasH = Float32Array.from(Object.values(brainData.biasH));
            tempNN.weightsHO = Float32Array.from(Object.values(brainData.weightsHO));
            tempNN.biasO = Float32Array.from(Object.values(brainData.biasO));
            bestBrain = tempNN;
            console.log("Loaded saved best brain!");
        } catch (e) {
            console.error("Failed to load brain", e);
        }
    }

    if (gameMode === 'AI') {
        gameStarted = true;
        
        // Spawn first pipe immediately for AI so they have something to see
        pipes.push(new Pipe());

        for (let i = 0; i < POPULATION_SIZE; i++) {
            let b = new Bird();
            if (bestBrain && i < POPULATION_SIZE / 2) {
                 if (i === 0) {
                     b.brain = bestBrain.copy();
                 } else {
                     b.brain = bestBrain.copy();
                     b.brain.mutate(0.1);
                 }
            }
            birds.push(b);
        }
    } else {
        // Human Mode
        humanBird = new Bird(null); // No brain needed
        humanScore = 0;
        isGameOver = false;
        speedMultiplier = 1; // Force normal speed
        gameStarted = false;
        
        // Ensure pipes are empty for human mode initially
        pipes = [];
    }
    
    // Ensure animate is not already running or double scheduled
    // But since we cancelled it at start, we are good.
    animate();
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground(ctx, canvas.width, canvas.height);

    if (gameMode === 'AI') {
        // Speed up logic
        for (let n = 0; n < speedMultiplier; n++) {
            if (frameCount % PIPE_SPAWN_RATE == 0) {
                pipes.push(new Pipe());
            }
            frameCount++;

            for (let i = pipes.length - 1; i >= 0; i--) {
                pipes[i].update();
                
                if (pipes[i].x + pipes[i].width < 60 && !pipes[i].passed) {
                    pipes[i].passed = true;
                    for (let bird of birds) {
                        bird.score += 1; 
                    }
                }

                for (let j = birds.length - 1; j >= 0; j--) {
                    if (pipes[i].hits(birds[j])) {
                        savedBirds.push(birds.splice(j, 1)[0]);
                    }
                }

                if (pipes[i].offscreen()) {
                    pipes.splice(i, 1);
                }
            }
            
            for (let bird of birds) {
                bird.score += 0.01; 
            }

            for (let i = birds.length - 1; i >= 0; i--) {
                if (birds[i].y > canvas.height || birds[i].y < 0) {
                    savedBirds.push(birds.splice(i, 1)[0]);
                }
            }

            for (let bird of birds) {
                bird.think(pipes);
                bird.update();
            }

            if (birds.length === 0) {
                nextGeneration();
            }
        }

        // Drawing
        for (let pipe of pipes) {
            pipe.draw();
        }
        for (let bird of birds) {
            bird.draw();
        }
        
        // UI
        document.getElementById('gen').innerText = generation;
        document.getElementById('alive').innerText = birds.length;
        document.getElementById('score').innerText = Math.floor(highScore);

    } else {
        // HUMAN MODE
        if (!gameStarted) {
            // Get Ready State
            humanBird.y = canvas.height / 2 + Math.sin(Date.now() / 200) * 10;
            humanBird.velocity = 0;
            humanBird.draw();
            
            ctx.fillStyle = '#fff';
            ctx.font = '30px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('Get Ready!', canvas.width/2, canvas.height/2 - 50);
            ctx.font = '20px Arial';
            ctx.fillText('Press Jump to Start', canvas.width/2, canvas.height/2 + 50);
        } else if (!isGameOver) {
            if (frameCount % PIPE_SPAWN_RATE == 0) {
                pipes.push(new Pipe());
            }
            frameCount++;

            // Update Pipes
            for (let i = pipes.length - 1; i >= 0; i--) {
                pipes[i].update();
                
                if (pipes[i].x + pipes[i].width < 60 && !pipes[i].passed) {
                    pipes[i].passed = true;
                    humanScore++;
                    if (humanScore > humanBest) humanBest = humanScore;
                }

                if (pipes[i].hits(humanBird)) {
                    gameOver();
                }

                if (pipes[i].offscreen()) {
                    pipes.splice(i, 1);
                }
            }

            // Update Bird
            if (humanBird.y > canvas.height || humanBird.y < 0) {
                gameOver();
            }
            humanBird.update();
            
            // Draw Pipes
            for (let pipe of pipes) {
                pipe.draw();
            }
            humanBird.draw();
        } else {
            // Game Over State
            for (let pipe of pipes) {
                pipe.draw();
            }
            humanBird.draw();
        }

        // UI
        document.getElementById('humanScore').innerText = humanScore;
        document.getElementById('humanBest').innerText = humanBest;
        
        if (isGameOver) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#fff';
            ctx.font = '30px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('GAME OVER', canvas.width/2, canvas.height/2);
            ctx.font = '20px Arial';
            ctx.fillText('Press Space to Restart', canvas.width/2, canvas.height/2 + 40);
        }
    }

    animationId = requestAnimationFrame(animate);
}

function gameOver() {
    isGameOver = true;
}

function resetHumanGame() {
    humanBird = new Bird(null);
    pipes = [];
    frameCount = 0;
    humanScore = 0;
    isGameOver = false;
    gameStarted = false;
}

// Mode Switching
document.getElementById('aiModeBtn').addEventListener('click', () => {
    if (gameMode !== 'AI') {
        gameMode = 'AI';
        document.getElementById('aiModeBtn').classList.add('active');
        document.getElementById('humanModeBtn').classList.remove('active');
        
        document.getElementById('aiStats').style.display = 'flex';
        document.getElementById('aiControls').style.display = 'block';
        document.getElementById('descText').style.display = 'block';
        
        document.getElementById('humanStats').style.display = 'none';
        document.getElementById('humanDesc').style.display = 'none';
        
        setup(); // Restart game in AI mode
    }
});

document.getElementById('humanModeBtn').addEventListener('click', () => {
    if (gameMode !== 'HUMAN') {
        gameMode = 'HUMAN';
        document.getElementById('humanModeBtn').classList.add('active');
        document.getElementById('aiModeBtn').classList.remove('active');
        
        document.getElementById('humanStats').style.display = 'flex';
        document.getElementById('humanDesc').style.display = 'block';

        document.getElementById('aiStats').style.display = 'none';
        document.getElementById('aiControls').style.display = 'none';
        document.getElementById('descText').style.display = 'none';
        
        setup(); // Restart game in Human mode
    }
});

// Human Controls
document.addEventListener('keydown', (e) => {
    if (gameMode === 'HUMAN') {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
            if (isGameOver) {
                resetHumanGame();
            } else if (!gameStarted) {
                gameStarted = true;
                humanBird.up();
            } else {
                humanBird.up();
            }
            e.preventDefault(); // Prevent scrolling
        }
    }
});
// Touch controls for mobile
canvas.addEventListener('touchstart', (e) => {
    if (gameMode === 'HUMAN') {
        if (isGameOver) {
            resetHumanGame();
        } else if (!gameStarted) {
            gameStarted = true;
            humanBird.up();
        } else {
            humanBird.up();
        }
        e.preventDefault();
    }
}, {passive: false});

// Controls
document.getElementById('speedBtn').addEventListener('click', () => {
    if (speedMultiplier === 1) speedMultiplier = 5;
    else if (speedMultiplier === 5) speedMultiplier = 100;
    else speedMultiplier = 1;
    document.getElementById('speedBtn').innerText = `Speed: x${speedMultiplier}`;
});

document.getElementById('saveBtn').addEventListener('click', () => {
    // Find the best bird (highest score current)
    // Or if all dead, use previous best?
    
    let bestBird = birds[0];
    if (!bestBird && savedBirds.length > 0) {
        // If all dead this frame (unlikely inside animate), pick best from saved
        savedBirds.sort((a, b) => b.score - a.score);
        bestBird = savedBirds[0];
    } else if (birds.length > 0) {
        // Pick the one with highest score among alive
        bestBird = birds.reduce((prev, current) => (prev.score > current.score) ? prev : current);
    }

    if (bestBird) {
        let json = JSON.stringify(bestBird.brain);
        localStorage.setItem('bestBird', json);
        alert(`Saved Brain of bird with score: ${Math.floor(bestBird.score)}`);
    }
});
