# Sondages en direct

TP réalisé avec Expres TypeScript et socket.IO.

Dépôt Git : https://github.com/lukaab/tpFinalWebTempsReel

## Lancement

```bash
docker compose up --build -d
```

- Participant : <http://localhost:3000>
- Animateur : <http://localhost:3000/admin.html>
- Token animateur : `secret`

## Fonctionnalités

- F1 à F9 : réalisées

## Événements Socket.IO

- Connexion participant : client vers serveur avec `{ pseudo }`
- `connect_error` : serveur vers client avec la raison du refus
- `room:join` : client vers serveur avec le nom de la salle
- `room:participants` : serveur vers salle avec la liste des pseudos
- Connexion `/admin` : animateur vers serveur avec `{ token }`
- `poll:open` : animateur vers serveur avec `{ room, question, choices }`
- `poll:close` : animateur vers serveur avec le nom de la salle
- `poll:opened` : serveur vers salle avec `{ poll, results }`
- `poll:closed` : serveur vers salle avec `{ poll, results }`
- `poll:vote` : participant vers serveur avec `{ pollId, choice }`
- `poll:results` : serveur vers salle et animateur avec `{ poll, results }`
