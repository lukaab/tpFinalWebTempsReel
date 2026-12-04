import express from "express";

const app = express();

app.use(express.static("public"));

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`Client démarré sur http://localhost:${PORT}`);
});

