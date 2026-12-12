const http = require("http");
const fs = require("fs");
const path = require("path");
const { WebSocketServer } = require("ws");

const PORT = Number(process.env.PORT || 3000);
const publicDir = path.join(__dirname, "public");
const players = new Map();

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const server = http.createServer((request, response) => {
  const pathname = request.url === "/" ? "/index.html" : request.url;
  const filePath = path.join(publicDir, path.normalize(pathname).replace(/^[/\\]+/, ""));

  if (!filePath.startsWith(publicDir)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500);
      response.end(error.code === "ENOENT" ? "Not found" : "Server error");
      return;
    }

    response.writeHead(200, { "Content-Type": types[path.extname(filePath)] || "application/octet-stream" });
    response.end(data);
  });
});

const wss = new WebSocketServer({ server });

function broadcast(message, excludedId) {
  const payload = JSON.stringify(message);
  for (const [id, player] of players) {
    if (id !== excludedId && player.socket.readyState === 1) {
      player.socket.send(payload);
    }
  }
}

function send(socket, message) {
  if (socket.readyState === 1) socket.send(JSON.stringify(message));
}

wss.on("connection", (socket) => {
  const id = cryptoRandomId();
  const player = {
    id,
    name: `Player-${id.slice(0, 4)}`,
    x: 400 + Math.floor(Math.random() * 100),
    y: 300 + Math.floor(Math.random() * 100),
    color: randomColor(),
    socket,
  };
  players.set(id, player);

  send(socket, {
    type: "init",
    id,
    players: [...players.values()].map(publicPlayer),
  });
  broadcast({ type: "joined", player: publicPlayer(player) }, id);

  socket.on("message", (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (message.type === "name" && typeof message.name === "string") {
      const name = message.name.trim().slice(0, 18);
      if (name) {
        player.name = name;
        broadcast({ type: "player", player: publicPlayer(player) });
      }
    }

    if (message.type === "move") {
      const x = Number(message.x);
      const y = Number(message.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;

      player.x = Math.max(20, Math.min(780, x));
      player.y = Math.max(20, Math.min(580, y));
      broadcast({ type: "player", player: publicPlayer(player) }, id);
    }
  });

  socket.on("close", () => {
    players.delete(id);
    broadcast({ type: "left", id });
  });
});

function publicPlayer(player) {
  return { id: player.id, name: player.name, x: player.x, y: player.y, color: player.color };
}

function cryptoRandomId() {
  return require("crypto").randomBytes(8).toString("hex");
}

function randomColor() {
  const colors = ["#64b5f6", "#81c784", "#ffb74d", "#f06292", "#ba68c8", "#4db6ac"];
  return colors[Math.floor(Math.random() * colors.length)];
}

server.listen(PORT, "0.0.0.0", () => {
  console.log(`MMORPG server listening on http://0.0.0.0:${PORT}`);
});
