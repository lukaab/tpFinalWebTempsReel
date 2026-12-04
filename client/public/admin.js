const adminForm = document.querySelector("#admin-login");
const tokenInput = document.querySelector("#token");
const adminError = document.querySelector("#admin-error");
const adminSection = document.querySelector("#admin");
const adminStatus = document.querySelector("#admin-status");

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
});

adminSocket.on("connect_error", (error) => {
  adminError.textContent = error.message;
});
