import cors from "cors";
import express from "express";
import { Server } from "socket.io";
import type { Participant } from "./types.js";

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

const participants = new Map<string, Participant>();

io.use((socket, next) => {
  const value = socket.handshake.auth.pseudo;

  if (typeof value !== "string" || value.trim() === "") {
    return next(new Error("Le pseudo est obligatoire."));
  }

  const pseudo = value.trim();
  const pseudoIsTaken = [...participants.values()].some(
    (participant) => participant.pseudo === pseudo,
  );

  if (pseudoIsTaken) {
    return next(new Error("Ce pseudo est déjà utilisé"));
  }

  socket.handshake.auth.pseudo = pseudo;
  next();
});

io.on("connection", (socket) => {
  const participant: Participant = {
    pseudo: socket.handshake.auth.pseudo,
    room: null,
  };

  participants.set(socket.id, participant);
  console.log("Connecté :", participant.pseudo);

  socket.on("disconnect", () => {
    participants.delete(socket.id);
    console.log("Parti :", participant.pseudo);
  });
});

