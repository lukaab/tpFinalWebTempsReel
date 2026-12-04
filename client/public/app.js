const loginForm = document.querySelector("#login-form");
const pseudoInput = document.querySelector("#pseudo");
const loginError = document.querySelector("#login-error");
const participantSection = document.querySelector("#participant");
const currentPseudo = document.querySelector("#current-pseudo");
const status = document.querySelector("#status");
const roomButtons = document.querySelectorAll("[data-room]");
const currentRoom = document.querySelector("#current-room");
const roomSection = document.querySelector("#room");
const participantsList = document.querySelector("#participants");
const currentPollSection = document.querySelector("#current-poll");
const pollQuestion = document.querySelector("#poll-question");
const pollChoices = document.querySelector("#poll-choices");
const voteMessage = document.querySelector("#vote-message");
const pollResults = document.querySelector("#poll-results");
const finalPollSection = document.querySelector("#final-poll");
const finalQuestion = document.querySelector("#final-question");
const finalResults = document.querySelector("#final-results");

function renderResults(element, results) {
  element.innerHTML = Object.entries(results)
    .map(([choice, total]) => `<li>${choice} : ${total}</li>`)
    .join("");
}

const socket = io("http://localhost:3001", {
  autoConnect: false,
  transports: ["websocket"],
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loginError.textContent = "";
  socket.auth = { pseudo: pseudoInput.value };
  socket.connect();
});

socket.on("connect", () => {
  currentPseudo.textContent = pseudoInput.value.trim();
  loginForm.hidden = true;
  participantSection.hidden = false;
  status.textContent = "Connecté au serveur";
  status.className = "connected";
});

socket.on("disconnect", () => {
  status.textContent = "Déconnecté du serveur";
  status.className = "disconnected";
  currentRoom.textContent = "aucune";
  roomSection.hidden = true;
  participantsList.innerHTML = "";
  currentPollSection.hidden = true;
  pollChoices.innerHTML = "";
  voteMessage.textContent = "";
  pollResults.innerHTML = "";
  finalPollSection.hidden = true;
  finalResults.innerHTML = "";
});

socket.on("connect_error", (error) => {
  loginError.textContent = error.message;
});

for (const button of roomButtons) {
  button.addEventListener("click", () => {
    const room = button.dataset.room;
    socket.emit("room:join", room);
    currentRoom.textContent = room;
    roomSection.hidden = false;
    currentPollSection.hidden = true;
    pollChoices.innerHTML = "";
    voteMessage.textContent = "";
    pollResults.innerHTML = "";
    finalPollSection.hidden = true;
    finalResults.innerHTML = "";
  });
}

socket.on("room:participants", (pseudos) => {
  participantsList.innerHTML = pseudos
    .map((pseudo) => `<li>${pseudo}</li>`)
    .join("");
});

socket.on("poll:opened", ({ poll, results }) => {
  pollQuestion.textContent = poll.question;
  pollChoices.innerHTML = poll.choices
    .map(
      (choice, index) =>
        `<li><button type="button" data-choice-index="${index}">${choice}</button></li>`,
    )
    .join("");
  voteMessage.textContent = "";
  renderResults(pollResults, results);

  for (const button of pollChoices.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      const choice = poll.choices[Number(button.dataset.choiceIndex)];

      socket.emit("poll:vote", { pollId: poll.id, choice }, (reply) => {
        voteMessage.textContent = reply.message;
        voteMessage.className = reply.ok ? "connected" : "disconnected";

        if (reply.ok) {
          for (const choiceButton of pollChoices.querySelectorAll("button")) {
            choiceButton.disabled = true;
          }
        }
      });
    });
  }

  finalPollSection.hidden = true;
  currentPollSection.hidden = false;
});

socket.on("poll:results", ({ results }) => {
  renderResults(pollResults, results);
});

socket.on("poll:closed", ({ poll, results }) => {
  finalQuestion.textContent = poll.question;
  renderResults(finalResults, results);
  currentPollSection.hidden = true;
  finalPollSection.hidden = false;
});

