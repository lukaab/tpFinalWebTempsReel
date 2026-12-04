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
const rooms = ["Salle 1", "Salle 2", "Salle 3"];

function sendParticipants(room: string) {
  const pseudos = [...participants.values()]
    .filter((participant) => participant.room === room)
    .map((participant) => participant.pseudo);

  io.to(room).emit("room:participants", pseudos);
}

const admin = io.of("/admin");

admin.use((socket, next) => {
  const token = socket.handshake.auth.token;

  if (
    typeof token !== "string" ||
    token === "" ||
    token !== process.env.ADMIN_TOKEN
  ) {
    return next(new Error("Token animateur incorrect."));
  }

  next();
});

admin.on("connection", (socket) => {
  console.log("Animateur connecté :", socket.id);
});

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

  socket.on("room:join", (room: string) => {
    if (!rooms.includes(room) || participant.room === room) return;

    const previousRoom = participant.room;

    if (previousRoom) {
      socket.leave(previousRoom);
      participant.room = null;
      sendParticipants(previousRoom);
    }

    socket.join(room);
    participant.room = room;
    sendParticipants(room);
  });

  socket.on("disconnect", () => {
    const room = participant.room;
    participants.delete(socket.id);

    if (room) sendParticipants(room);

    console.log("Parti :", participant.pseudo);
  });
});

