import cors from "cors";
import express from "express";
import { Server } from "socket.io";
import type { Participant, Poll, Vote } from "./types.js";

type OpenPollData = {
  room: string;
  question: string;
  choices: string[];
};

type VoteData = {
  pollId: number;
  choice: string;
};

type Reply = {
  ok: boolean;
  message: string;
};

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
const polls: Poll[] = [];
const votes: Vote[] = [];
let nextPollId = 1;

function sendParticipants(room: string) {
  const pseudos = [...participants.values()]
    .filter((participant) => participant.room === room)
    .map((participant) => participant.pseudo);

  io.to(room).emit("room:participants", pseudos);
}

function getResults(poll: Poll) {
  const results: Record<string, number> = {};

  for (const choice of poll.choices) {
    results[choice] = votes.filter(
      (vote) => vote.pollId === poll.id && vote.choice === choice,
    ).length;
  }

  return results;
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

  socket.on(
    "poll:open",
    (data: OpenPollData, ack: (reply: Reply) => void) => {
      if (!data || !rooms.includes(data.room)) {
        return ack({ ok: false, message: "Salle inconnue" });
      }

      if (typeof data.question !== "string" || data.question.trim() === "") {
        return ack({ ok: false, message: "La question est obligatoire" });
      }

      if (
        !Array.isArray(data.choices) ||
        data.choices.length < 2 ||
        data.choices.length > 4 ||
        data.choices.some(
          (choice) => typeof choice !== "string" || choice.trim() === "",
        )
      ) {
        return ack({
          ok: false,
          message: "Le sondage doit avoir entre 2 et 4 choix",
        });
      }

      const currentPoll = polls.find(
        (poll) => poll.room === data.room && poll.open,
      );

      if (currentPoll) {
        return ack({
          ok: false,
          message: "Un sondage est déjà ouvert dans cette salle.",
        });
      }

      const poll: Poll = {
        id: nextPollId++,
        room: data.room,
        question: data.question.trim(),
        choices: data.choices.map((choice) => choice.trim()),
        open: true,
      };

      polls.push(poll);
      io.to(poll.room).emit("poll:opened", {
        poll,
        results: getResults(poll),
      });
      ack({ ok: true, message: "Sondage ouvert" });
    },
  );

  socket.on(
    "poll:close",
    (room: string, ack: (reply: Reply) => void) => {
      if (!rooms.includes(room)) {
        return ack({ ok: false, message: "Salle inconnue." });
      }

      const poll = polls.find((item) => item.room === room && item.open);

      if (!poll) {
        return ack({
          ok: false,
          message: "Aucun sondage d'ouvert dans cette salle",
        });
      }

      poll.open = false;
      const results = getResults(poll);

      io.to(room).emit("poll:closed", { poll, results });
      ack({ ok: true, message: "Sondage clôturé." });
    },
  );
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
  const votedPolls = new Set<number>();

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

    const currentPoll = polls.find(
      (poll) => poll.room === room && poll.open,
    );

    if (currentPoll) {
      socket.emit("poll:opened", {
        poll: currentPoll,
        results: getResults(currentPoll),
      });
    }
  });

  socket.on(
    "poll:vote",
    (data: VoteData, ack: (reply: Reply) => void) => {
      const poll = polls.find((item) => item.id === data?.pollId);

      if (!poll || !poll.open) {
        return ack({ ok: false, message: "Sondage clos" });
      }

      if (participant.room !== poll.room) {
        return ack({
          ok: false,
          message: "Vous n'êtes pas dans la salle du sondage",
        });
      }

      if (!poll.choices.includes(data.choice)) {
        return ack({ ok: false, message: "Choix inconnu" });
      }

      if (votedPolls.has(poll.id)) {
        return ack({ ok: false, message: "Vous avez déjà voté" });
      }

      const vote: Vote = {
        pollId: poll.id,
        pseudo: participant.pseudo,
        choice: data.choice,
      };

      votes.push(vote);
      votedPolls.add(poll.id);

      const update = { poll, results: getResults(poll) };
      io.to(poll.room).emit("poll:results", update);
      admin.emit("poll:results", update);
      ack({ ok: true, message: "Vote accepté" });
    },
  );

  socket.on("disconnect", () => {
    const room = participant.room;
    participants.delete(socket.id);

    if (room) sendParticipants(room);

    console.log("Parti :", participant.pseudo);
  });
});

