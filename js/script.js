const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// ===== Game Variables =====
let player, bullets, enemies, keys, score, level, gameOver, paused, enemyDirection, enemySpeed;

// ===== Start/Navigation =====
const startScreen = document.getElementById("start-screen");
const instructionsScreen = document.getElementById("instructions-screen");
const leaderboardScreen = document.getElementById("leaderboard-screen");
const gameOverScreen = document.getElementById("game-over-screen");
const finalScoreText = document.getElementById("final-score");
const leaderboardList = document.getElementById("leaderboard-list");
const gameHud = document.getElementById("game-hud");
const hudScore = document.getElementById("hud-score");
const hudLives = document.getElementById("hud-lives");
const hudLevel = document.getElementById("hud-level");

document.getElementById("start-btn").onclick = startGame;
document.getElementById("instructions-btn").onclick = showInstructions;
document.getElementById("leaderboard-btn").onclick = showLeaderboard;
document.getElementById("restart-btn").onclick = startGame;
document.querySelectorAll(".back-btn").forEach((b) => (b.onclick = showStart));

document.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "KeyP" && !e.repeat) togglePause();
});
document.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

function showStart() {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  startScreen.classList.remove("hidden");
  canvas.classList.add("hidden");
  gameHud.classList.add("hidden");
}

function showInstructions() {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  instructionsScreen.classList.remove("hidden");
  gameHud.classList.add("hidden");
}

function showLeaderboard() {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  leaderboardScreen.classList.remove("hidden");
  gameHud.classList.add("hidden");
  loadLeaderboard();
}

// ===== Game Setup =====
function resetGame() {
  player = { x: 375, y: 550, width: 50, height: 20, speed: 5, lives: 3, shotCooldown: 0 };
  bullets = [];
  enemies = [];
  keys = {};
  score = 0;
  level = 1;
  gameOver = false;
  paused = false;
  enemyDirection = 1;
  enemySpeed = 1;
  spawnEnemies(level);
}

function spawnEnemies(level) {
  enemies = [];
  const rows = Math.min(6, level + 2);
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
  enemySpeed = 1 + level * 0.15;
}

function startGame() {
  document.querySelectorAll(".screen").forEach((s) => s.classList.add("hidden"));
  canvas.classList.remove("hidden");
  gameHud.classList.remove("hidden");
  resetGame();
  requestAnimationFrame(gameLoop);
}

// ===== Game Logic =====
function updateGame() {
  if (gameOver) return;
  if (paused) {
    drawGame();
    return;
  }

  // Player movement
  if (keys["ArrowLeft"]) player.x -= player.speed;
  if (keys["ArrowRight"]) player.x += player.speed;
  player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));

  // Shooting cooldown
  if (player.shotCooldown > 0) player.shotCooldown -= 1;
  if (keys["Space"] && bullets.length < 5 && player.shotCooldown <= 0) {
    bullets.push({
      x: player.x + player.width / 2 - 2,
      y: player.y,
      width: 4,
      height: 10,
    });
    player.shotCooldown = 12;
    keys["Space"] = false;
  }

  // Bullets move
  bullets.forEach((b) => (b.y -= 8));
  bullets = bullets.filter((b) => b.y > 0);

  // Enemy movement & collision
  let edgeHit = false;
  enemies.forEach((e) => {
    if (!e.alive) return;
    e.x += enemyDirection * enemySpeed;
    if (e.x <= 0 || e.x + e.width >= canvas.width) edgeHit = true;
  });

  if (edgeHit) {
    enemyDirection *= -1;
    enemies.forEach((e) => {
      if (e.alive) e.y += 20;
    });
  }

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

  if (enemies.every((e) => !e.alive)) {
    level++;
    spawnEnemies(level);
    player.lives = Math.min(player.lives + 1, 5);
  }

  player.speed = 5 + Math.min(level, 6);

  enemies.forEach((en) => {
    if (en.alive && en.y + en.height >= player.y) {
      triggerGameOver();
    }
  });

  updateHUD();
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

  if (paused) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0ff";
    ctx.font = "44px Orbitron";
    ctx.fillText("PAUSED", canvas.width / 2 - 90, canvas.height / 2);
  }
}

function gameLoop() {
  updateGame();
  if (!gameOver) requestAnimationFrame(gameLoop);
}

function togglePause() {
  if (canvas.classList.contains("hidden") || gameOver) return;
  paused = !paused;
  updateHUD();
}

function updateHUD() {
  hudScore.textContent = `Score: ${score}`;
  hudLives.textContent = `Lives: ${player?.lives ?? 0}`;
  hudLevel.textContent = `Level: ${level}`;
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
