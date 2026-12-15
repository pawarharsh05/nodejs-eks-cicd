const express = require("express");

const app = express();
const PORT = Number.parseInt(process.env.PORT || "3000", 10);

app.disable("x-powered-by");

app.get("/", (_req, res) => {
  res.send("Node.js application is running!");
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "UP" });
});

// Keep the app importable so tests can start it on an ephemeral port.
if (require.main === module) {
  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log("Server running on port " + PORT);
  });

  const shutdown = (signal) => {
    console.log(signal + " received; closing HTTP server");
    server.close((error) => {
      if (error) {
        console.error("Failed to close HTTP server cleanly:", error);
        process.exitCode = 1;
      }
    });
  };

  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

module.exports = app;
