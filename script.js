const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = {
  I: '#52e3ff',
  O: '#ffe66e',
  T: '#bc8cff',
  S: '#72ff8d',
  Z: '#ff7c8a',
  J: '#7ea7ff',
  L: '#ffbb72'
};

const SHAPES = {
  I: [[1, 1, 1, 1]],
  O: [
    [1, 1],
    [1, 1]
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1]
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0]
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1]
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1]
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1]
  ]
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const linesEl = document.getElementById('lines');
const statusEl = document.getElementById('status');
const restartBtn = document.getElementById('restart');

let board;
let current;
let dropCounter;
let dropInterval;
let lastTime;
let animationId;
let score;
let lines;
let level;
let paused;
let gameOver;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function randomPiece() {
  const types = Object.keys(SHAPES);
  const type = types[Math.floor(Math.random() * types.length)];
  const matrix = SHAPES[type].map((row) => [...row]);
  return {
    type,
    color: COLORS[type],
    matrix,
    x: Math.floor((COLS - matrix[0].length) / 2),
    y: 0
  };
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = '#12142a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const value = board[y][x];
      if (value) {
        drawCell(x, y, value);
      }
    }
  }
}

function drawPiece(piece) {
  piece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        drawCell(piece.x + x, piece.y + y, piece.color);
      }
    });
  });
}

function collide(piece, offsetX = 0, offsetY = 0, matrix = piece.matrix) {
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix[y].length; x += 1) {
      if (!matrix[y][x]) continue;
      const newX = piece.x + x + offsetX;
      const newY = piece.y + y + offsetY;
      if (newX < 0 || newX >= COLS || newY >= ROWS) return true;
      if (newY >= 0 && board[newY][newX]) return true;
    }
  }
  return false;
}

function merge(piece) {
  piece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        const boardY = piece.y + y;
        if (boardY >= 0) {
          board[boardY][piece.x + x] = piece.color;
        }
      }
    });
  });
}

function clearLines() {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y -= 1) {
    if (board[y].every((cell) => cell !== 0)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      cleared += 1;
      y += 1;
    }
  }

  if (!cleared) return;

  const pointsByLines = [0, 100, 300, 500, 800];
  score += pointsByLines[cleared] * level;
  lines += cleared;
  level = Math.floor(lines / 10) + 1;
  dropInterval = Math.max(130, 900 - (level - 1) * 80);
  updateHUD();
}

function spawnPiece() {
  current = randomPiece();
  if (collide(current)) {
    gameOver = true;
    statusEl.textContent = '게임 오버! 다시 시작 버튼을 눌러주세요.';
    cancelAnimationFrame(animationId);
  }
}

function rotateMatrix(matrix) {
  const rotated = matrix[0].map((_, i) => matrix.map((row) => row[i]).reverse());
  return rotated;
}

function rotatePiece() {
  const rotated = rotateMatrix(current.matrix);
  if (!collide(current, 0, 0, rotated)) {
    current.matrix = rotated;
    return;
  }

  const kicks = [-1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(current, kick, 0, rotated)) {
      current.x += kick;
      current.matrix = rotated;
      return;
    }
  }
}

function softDrop() {
  if (!collide(current, 0, 1)) {
    current.y += 1;
    return;
  }
  merge(current);
  clearLines();
  spawnPiece();
}

function hardDrop() {
  while (!collide(current, 0, 1)) {
    current.y += 1;
  }
  softDrop();
}

function updateHUD() {
  scoreEl.textContent = String(score);
  levelEl.textContent = String(level);
  linesEl.textContent = String(lines);
}

function gameLoop(time = 0) {
  if (paused || gameOver) return;

  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;

  if (dropCounter >= dropInterval) {
    softDrop();
    dropCounter = 0;
  }

  drawBoard();
  drawPiece(current);
  animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  dropInterval = 900;
  dropCounter = 0;
  lastTime = 0;
  paused = false;
  gameOver = false;
  statusEl.textContent = '게임 시작! 즐겁게 플레이하세요.';
  updateHUD();
  spawnPiece();
  drawBoard();
  drawPiece(current);
  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(gameLoop);
}

window.addEventListener('keydown', (event) => {
  if (gameOver) return;

  if (event.key.toLowerCase() === 'p') {
    paused = !paused;
    statusEl.textContent = paused ? '일시정지 중... P를 눌러 재개하세요.' : '게임 재개!';
    if (!paused) {
      lastTime = performance.now();
      animationId = requestAnimationFrame(gameLoop);
    }
    return;
  }

  if (paused) return;

  if (event.key === 'ArrowLeft' && !collide(current, -1, 0)) {
    current.x -= 1;
  } else if (event.key === 'ArrowRight' && !collide(current, 1, 0)) {
    current.x += 1;
  } else if (event.key === 'ArrowDown') {
    softDrop();
    dropCounter = 0;
  } else if (event.key === 'ArrowUp') {
    rotatePiece();
  } else if (event.code === 'Space') {
    event.preventDefault();
    hardDrop();
    dropCounter = 0;
  }

  drawBoard();
  drawPiece(current);
});

restartBtn.addEventListener('click', startGame);

startGame();
