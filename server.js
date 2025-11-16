const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);
const path = require("path");
const open = require("open").default;


app.use(express.static(__dirname));
app.use(express.json());

// Simple login
const USERS = {
  you: "123",
  friend: "456"
};

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  if (USERS[username] && USERS[username] === password) {
    return res.json({ success: true });
  }
  res.json({ success: false });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "login.html"));
});


// Store online users
let onlineUsers = {};

io.on("connection", (socket) => {

  socket.on("registerUser", (username) => {
    onlineUsers[username] = socket.id;

    // Broadcast online status
    socket.broadcast.emit("userOnline", { username });
  });

  // Receive encrypted message
  socket.on("chat message", (payload) => {
    const { sender, id } = payload;

    io.emit("chat message", payload);
    io.to(onlineUsers[sender]).emit("messageDelivered", { id });
  });

  // Delivered ✓✓
  socket.on("msgDeliveredByClient", ({ id }) => {
    io.emit("msgDeliveredUpdate", { id });
  });

  // Seen ✓✓ blue
  socket.on("msgSeenByClient", ({ id }) => {
    io.emit("msgSeenUpdate", { id });
  });

  // TYPING
  socket.on("typing", ({ sender }) => {
    socket.broadcast.emit("typing", { sender });
  });

  socket.on("stopTyping", ({ sender }) => {
    socket.broadcast.emit("stopTyping", { sender });
  });

  // DISCONNECT
  socket.on("disconnect", () => {
    let userGoingOffline = null;

    for (let user in onlineUsers) {
      if (onlineUsers[user] === socket.id) {
        userGoingOffline = user;
        delete onlineUsers[user];
      }
    }

    if (userGoingOffline) {
      const lastSeen = Date.now();
      socket.broadcast.emit("userOffline", { username: userGoingOffline, lastSeen });
    }
  });

});


// START SERVER + AUTO OPEN BROWSER
http.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
  
;
});
