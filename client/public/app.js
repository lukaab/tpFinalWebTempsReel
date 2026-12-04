const status = document.querySelector("#status");
const socket = io("http://localhost:3001", {
  transports: ["websocket"],
});

socket.on("connect", () => {
  status.textContent = `Connecté au serveur (${socket.id})`;
  status.className = "connected";
});

socket.on("disconnect", () => {
  status.textContent = "Déconnecté du serveur";
  status.className = "disconnected";
});

socket.on("connect_error", (error) => {
  status.textContent = `Erreur : ${error.message}`;
  status.className = "disconnected";
});

