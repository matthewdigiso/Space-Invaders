const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ===== Game Variables =====
let player, bullets, enemies, keys, score, level, gameOver;

// ===== Start/Navigation =====
const startScreen = document.getElementById("start-screen");
const instructionsScreen = document.getElementById("instructions-screen");
const leaderboardScreen = document.getElementById("leaderboard-screen");
const gameOverScreen = document.getElementById("game-over-screen");
const finalScoreText = document.getElementById("final-score");
const leaderboardList = document.getElementById("leaderboard-list");

document.getElementById("start-btn").onclick = startGame;
document.getElementById("instructions-btn").onclick = showInstructions;
document.getElementById("leaderboard-btn").onclick = showLeaderboard;
document.getElementById("restart-btn").onclick = startGame;
document.querySelectorAll(".back-btn").forEach((b) => (b.onclick = showStart));

function showStart() {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  startScreen.classList.remove("hidden");
  canvas.classList.add("hidden");
}

function showInstructions() {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  instructionsScreen.classList.remove("hidden");
}

function showLeaderboard() {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  leaderboardScreen.classList.remove("hidden");
  loadLeaderboard();
}

// ===== Game Setup =====
function resetGame() {
  player = { x: 375, y: 550, width: 50, height: 20, speed: 5, lives: 3 };
  bullets = [];
  enemies = [];
  keys = {};
  score = 0;
  level = 1;
  gameOver = false;
  spawnEnemies(level);
}

function spawnEnemies(level) {
  enemies = [];
  const rows = level + 2;
  const cols = 8;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      enemies.push({
        x: 80 * c + 60,
        y: 50 * r + 30,
        width: 40,
        height: 20,
        alive: true,
      });
    }
  }
}

document.addEventListener("keydown", (e) => {
  keys[e.code] = true;
});
document.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

function startGame() {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  canvas.classList.remove("hidden");
  resetGame();
  requestAnimationFrame(gameLoop);
}

// ===== Game Logic =====
function updateGame() {
  if (gameOver) return;

  // Player movement
  if (keys["ArrowLeft"]) player.x -= player.speed;
  if (keys["ArrowRight"]) player.x += player.speed;
  player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));

  // Shooting
  if (keys["Space"] && bullets.length < 5) {
    bullets.push({
      x: player.x + player.width / 2 - 2,
      y: player.y,
      width: 4,
      height: 10,
    });
    keys["Space"] = false;
  }

  // Bullets move
  bullets.forEach((b) => (b.y -= 8));
  bullets = bullets.filter((b) => b.y > 0);

  // Enemy movement & collision
  enemies.forEach((e) => (e.x += Math.sin(Date.now() / 400) * 0.5));

  bullets.forEach((b) => {
    enemies.forEach((en) => {
      if (
        en.alive &&
        b.x < en.x + en.width &&
        b.x + b.width > en.x &&
        b.y < en.y + en.height &&
        b.y + b.height > en.y
      ) {
        en.alive = false;
        b.y = -10;
        score += 10;
      }
    });
  });

  // Level complete
  if (enemies.every((e) => !e.alive)) {
    level++;
    spawnEnemies(level);
    player.lives++;
  }

  // Difficulty scaling
  player.speed = 5 + level;
  if (level > 3) enemies.forEach((e) => (e.y += Math.sin(Date.now() / 200) * 0.2));

  drawGame();
}

function drawGame() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Player
  ctx.fillStyle = "#00ffcc";
  ctx.fillRect(player.x, player.y, player.width, player.height);

  // Bullets
  ctx.fillStyle = "#0ff";
  bullets.forEach((b) => ctx.fillRect(b.x, b.y, b.width, b.height));

  // Enemies
  enemies.forEach((e) => {
    if (e.alive) {
      ctx.fillStyle = "#ff0077";
      ctx.fillRect(e.x, e.y, e.width, e.height);
    }
  });

  // Score & Info
  ctx.fillStyle = "#fff";
  ctx.font = "16px Orbitron";
  ctx.fillText(`Score: ${score}`, 20, 20);
  ctx.fillText(`Lives: ${player.lives}`, 120, 20);
  ctx.fillText(`Level: ${level}`, 220, 20);

  // Game over condition
  enemies.forEach((en) => {
    if (en.y + en.height >= player.y && en.alive) {
      triggerGameOver();
    }
  });
}

function gameLoop() {
  updateGame();
  if (!gameOver) requestAnimationFrame(gameLoop);
}

// ===== Game Over / Leaderboard =====
function triggerGameOver() {
  gameOver = true;
  canvas.classList.add("hidden");
  gameOverScreen.classList.remove("hidden");
  finalScoreText.textContent = `Your final score: ${score}`;
}

document.getElementById("score-form").onsubmit = (e) => {
  e.preventDefault();
  const name = document.getElementById("player-name").value.trim();
  if (!name) return;
  saveScore(name, score);
  document.getElementById("player-name").value = "";
  showLeaderboard();
};

// ===== Fake Leaderboard Storage (replace with Convex/Firebase) =====
function saveScore(name, score) {
  const existing = JSON.parse(localStorage.getItem("leaderboard") || "[]");
  existing.push({ name, score, date: new Date().toLocaleDateString() });
  existing.sort((a, b) => b.score - a.score);
  localStorage.setItem("leaderboard", JSON.stringify(existing.slice(0, 10)));
}

function loadLeaderboard() {
  const data = JSON.parse(localStorage.getItem("leaderboard") || "[]");
  leaderboardList.innerHTML = data
    .map((p) => `<li>${p.name} — ${p.score} pts (${p.date})</li>`)
    .join("");
}
