const adminForm = document.querySelector("#admin-login");
const tokenInput = document.querySelector("#token");
const adminError = document.querySelector("#admin-error");
const adminSection = document.querySelector("#admin");
const adminStatus = document.querySelector("#admin-status");
const pollForm = document.querySelector("#poll-form");
const pollRoom = document.querySelector("#poll-room");
const questionInput = document.querySelector("#question");
const choiceInputs = document.querySelectorAll(".choice");
const closePollButton = document.querySelector("#close-poll");
const pollMessage = document.querySelector("#poll-message");
const adminResultsSection = document.querySelector("#admin-results");
const adminPoll = document.querySelector("#admin-poll");
const adminResultsList = document.querySelector("#admin-results-list");

const adminSocket = io("http://localhost:3001/admin", {
  autoConnect: false,
  transports: ["websocket"],
});

adminForm.addEventListener("submit", (event) => {
  event.preventDefault();
  adminError.textContent = "";
  adminSocket.auth = { token: tokenInput.value };
  adminSocket.connect();
});

adminSocket.on("connect", () => {
  adminForm.hidden = true;
  adminSection.hidden = false;
  adminStatus.textContent = "Connecté comme animateur";
  adminStatus.className = "connected";
});

adminSocket.on("disconnect", () => {
  adminStatus.textContent = "Déconnecté du serveur";
  adminStatus.className = "disconnected";
  adminResultsSection.hidden = true;
});

adminSocket.on("connect_error", (error) => {
  adminError.textContent = error.message;
});

pollForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const choices = [...choiceInputs]
    .map((input) => input.value.trim())
    .filter((choice) => choice !== "");

  adminSocket.emit(
    "poll:open",
    {
      room: pollRoom.value,
      question: questionInput.value,
      choices,
    },
    (reply) => {
      pollMessage.textContent = reply.message;
      pollMessage.className = reply.ok ? "connected" : "disconnected";
      if (reply.ok) adminResultsSection.hidden = true;
    },
  );
});

closePollButton.addEventListener("click", () => {
  adminSocket.emit("poll:close", pollRoom.value, (reply) => {
    pollMessage.textContent = reply.message;
    pollMessage.className = reply.ok ? "connected" : "disconnected";
  });
});

adminSocket.on("poll:results", ({ poll, results }) => {
  adminPoll.textContent = `${poll.room} - ${poll.question}`;
  adminResultsList.innerHTML = Object.entries(results)
    .map(([choice, total]) => `<li>${choice} : ${total}</li>`)
    .join("");
  adminResultsSection.hidden = false;
});
