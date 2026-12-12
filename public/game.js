const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const statusElement = document.getElementById("status");
const nameInput = document.getElementById("name");
const playersElement = document.getElementById("players");
const players = new Map();
const keys = new Set();
let selfId = null;
let socket;

function connect() {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  socket = new WebSocket(`${protocol}//${location.host}`);

  socket.addEventListener("open", () => {
    statusElement.textContent = "Online";
    socket.send(JSON.stringify({ type: "name", name: nameInput.value }));
  });

  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);

    if (message.type === "init") {
      selfId = message.id;
      players.clear();
      message.players.forEach((player) => players.set(player.id, player));
      updatePlayers();
    }

    if (message.type === "joined") {
      players.set(message.player.id, message.player);
      updatePlayers();
    }

    if (message.type === "player") {
      players.set(message.player.id, message.player);
      updatePlayers();
    }

    if (message.type === "left") {
      players.delete(message.id);
      updatePlayers();
    }
  });

  socket.addEventListener("close", () => {
    statusElement.textContent = "Desconectado - reconectando...";
    setTimeout(connect, 1500);
  });
}

function updatePlayers() {
  playersElement.replaceChildren(
    ...[...players.values()].map((player) => {
      const item = document.createElement("li");
      item.textContent = player.id === selfId ? `${player.name} (vocÃª)` : player.name;
      return item;
    }),
  );
}

function sendMove() {
  if (!socket || socket.readyState !== WebSocket.OPEN || !selfId) return;
  const player = players.get(selfId);
  if (!player) return;

  let moved = false;
  if (keys.has("arrowleft") || keys.has("a")) { player.x -= 3; moved = true; }
  if (keys.has("arrowright") || keys.has("d")) { player.x += 3; moved = true; }
  if (keys.has("arrowup") || keys.has("w")) { player.y -= 3; moved = true; }
  if (keys.has("arrowdown") || keys.has("s")) { player.y += 3; moved = true; }

  player.x = Math.max(20, Math.min(780, player.x));
  player.y = Math.max(20, Math.min(580, player.y));

  if (moved) {
    socket.send(JSON.stringify({ type: "move", x: player.x, y: player.y }));
  }
}

function drawMap() {
  context.fillStyle = "#75a86b";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#6d9d63";
  for (let x = 0; x < 800; x += 80) {
    for (let y = 0; y < 600; y += 80) {
      if ((x / 80 + y / 80) % 2 === 0) context.fillRect(x, y, 80, 80);
    }
  }

  context.fillStyle = "#5d8e55";
  context.fillRect(0, 270, 800, 60);
  context.fillStyle = "#8fc0d0";
  context.fillRect(0, 282, 800, 36);

  context.fillStyle = "#8b6a45";
  context.fillRect(640, 80, 100, 80);
  context.fillStyle = "#c98d50";
  context.fillRect(655, 95, 70, 65);
  context.fillStyle = "#5c3d22";
  context.fillRect(684, 125, 14, 35);

  for (const player of players.values()) {
    context.beginPath();
    context.arc(player.x, player.y, 14, 0, Math.PI * 2);
    context.fillStyle = player.color;
    context.fill();
    context.strokeStyle = "#172033";
    context.lineWidth = 3;
    context.stroke();

    context.font = "bold 12px system-ui";
    context.textAlign = "center";
    context.fillStyle = "#172033";
    context.fillText(player.name, player.x, player.y - 20);
  }
}

function loop() {
  sendMove();
  drawMap();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", "w", "a", "s", "d"].includes(key)) {
    event.preventDefault();
    keys.add(key);
  }
});

window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

nameInput.addEventListener("change", () => {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "name", name: nameInput.value }));
  }
});

connect();
loop();
