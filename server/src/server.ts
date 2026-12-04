import cors from "cors";
import express from "express";
import { Server } from "socket.io";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

const PORT = Number(process.env.PORT) || 3001;

export const server = app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
  },
  transports: ["websocket"],
});

io.on("connection", (socket) => {
  console.log("Connecté :", socket.id);

  socket.on("disconnect", () => {
    console.log("Parti :", socket.id);
  });
});

