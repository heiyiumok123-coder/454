// 首次開啟時可輸入後端網址，之後會記住
const DEFAULT_SERVER_URL = "http://localhost:3000";
const URL_PARAM_KEY = "server";
const STORAGE_KEY = "snake_server_url";

function getServerUrl() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get(URL_PARAM_KEY);
  if (fromQuery) {
    localStorage.setItem(STORAGE_KEY, fromQuery);
    return fromQuery;
  }

  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) return saved;

  const input = window.prompt("請輸入你的 Socket.io 後端網址（例如 https://xxx.onrender.com）", DEFAULT_SERVER_URL);
  const finalUrl = input && input.trim() ? input.trim() : DEFAULT_SERVER_URL;
  localStorage.setItem(STORAGE_KEY, finalUrl);
  return finalUrl;
}

const SERVER_URL = getServerUrl();

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const boardEl = document.getElementById("board");

const socket = io(SERVER_URL, { transports: ["websocket", "polling"] });

let myId = null;
let gameState = null;

socket.on("connect", () => {
  statusEl.textContent = `已連線: ${socket.id}`;
});

socket.on("disconnect", () => {
  statusEl.textContent = "連線中斷，嘗試重連...";
});

socket.on("player:init", ({ id }) => {
  myId = id;
});

socket.on("state:update", (state) => {
  gameState = state;
  render();
});

window.addEventListener("keydown", (e) => {
  const map = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    s: "down",
    a: "left",
    d: "right"
  };
  const dir = map[e.key];
  if (dir) {
    e.preventDefault();
    socket.emit("player:direction", dir);
  }
});

function render() {
  if (!gameState) return;

  const { grid, food, players } = gameState;
  const cellW = canvas.width / grid.width;
  const cellH = canvas.height / grid.height;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 畫食物
  ctx.fillStyle = "#f43f5e";
  ctx.fillRect(food.x * cellW, food.y * cellH, cellW, cellH);

  // 畫所有蛇
  Object.values(players).forEach((p) => {
    p.snake.forEach((part, idx) => {
      if (!p.alive) {
        ctx.fillStyle = "#475569";
      } else if (idx === 0) {
        ctx.fillStyle = "#ffffff";
      } else {
        ctx.fillStyle = p.color;
      }
      ctx.fillRect(part.x * cellW, part.y * cellH, cellW - 1, cellH - 1);
    });
  });

  renderBoard(players);
}

function renderBoard(players) {
  const sorted = Object.values(players).sort((a, b) => b.score - a.score);
  const rows = sorted
    .map((p) => {
      const isMe = p.id === myId ? " (你)" : "";
      const state = p.alive ? "存活" : "出局";
      return `<li style="color:${p.color}">玩家 ${p.id.slice(0, 6)}${isMe} - 分數 ${p.score} - ${state}</li>`;
    })
    .join("");

  boardEl.innerHTML = `<strong>排行榜</strong><ul>${rows}</ul>`;
}
