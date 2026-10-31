import http from "http";
import dotenv from "dotenv";
import app from "./app.js";
import { initDb } from "./config/db.js";
import { seedDatabase } from "./config/seed.js";
import { initSocket } from "./config/socket.js";
dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // 1. Connect and initialize Database
  await initDb();

  // 2. Auto-seed Categories and Universities
  await seedDatabase();

  // 3. Create HTTP Server
  const server = http.createServer(app);

  // 4. Initialize Socket.IO
  const io = initSocket(server);

  // Set io instance in app so we can access it from controllers if needed
  app.set("io", io);

  // 5. Listen
  server.listen(PORT, () => {
    console.log(
      `CampusTrade Server running in production-mode on http://localhost:${PORT}`,
    );
  });
};

startServer().catch((error) => {
  console.error("Critical Server Initialization Failure:", error);
  process.exit(1);
});
