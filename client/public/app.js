const loginForm = document.querySelector("#login-form");
const pseudoInput = document.querySelector("#pseudo");
const loginError = document.querySelector("#login-error");
const participantSection = document.querySelector("#participant");
const currentPseudo = document.querySelector("#current-pseudo");
const status = document.querySelector("#status");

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
});

socket.on("connect_error", (error) => {
  loginError.textContent = error.message;
});

