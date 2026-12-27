const net = require("net");

const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || "127.0.0.1";

const SERVER_VERSION = "1.0.0";

const ALLOWED_URLS = [
  "https://google.com",
  "https://github.com",
];

function handleCommand(rawLine) {
  const line = rawLine.trim();
  if (!line) return null;

  const parts = line.split(/\s+/);
  const action = parts[0].toUpperCase();

  switch (action) {
    case "HEALTHZ": {
      return JSON.stringify({
        ok: true,
        status: "HEALTHY",
        timestamp: new Date().toISOString(),
      });
    }

    case "GET_URL": {
      return JSON.stringify({
        ok: true,
        action: "GET_URL",
        display_url: ALLOWED_URLS[0],
        allowedUrls: ALLOWED_URLS,
      });
    }

    case "VERSION": {
      return JSON.stringify({
        ok: true,
        version: SERVER_VERSION,
      });
    }

    default: {
      return JSON.stringify({
        ok: false,
        error: "UNKNOWN_ACTION",
        action,
        supportedActions: ["HEALTHZ", "GET_URL", "VERSION"],
      });
    }
  }
}

const sockets = new Set();
let isShuttingDown = false;

const server = net.createServer((socket) => {
  sockets.add(socket);
  socket.setEncoding("utf8");
  let buffer = "";

  socket.on("data", (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const response = handleCommand(line);
      if (response) {
        socket.write(`${response}\n`);
      }
    }
  });

  socket.on("close", () => {
    sockets.delete(socket);
  });

  socket.on("error", (err) => {
    console.error("Socket error:", err.message);
  });
});

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`Received ${signal}, shutting down TCP server...`);

  server.close((err) => {
    if (err) {
      console.error("Error closing TCP server:", err.message);
      process.exit(1);
    }
    console.log("TCP server closed.");
    process.exit(0);
  });

  for (const socket of sockets) {
    socket.end();
  }

  const forceTimer = setTimeout(() => {
    for (const socket of sockets) {
      socket.destroy();
    }
    process.exit(1);
  }, 5000);
  forceTimer.unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

server.listen(PORT, HOST, () => {
  console.log(`TCP server listening on ${HOST}:${PORT} (v${SERVER_VERSION})`);
});
