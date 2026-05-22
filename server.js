const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

// TUTAJ JEST NAPRAWA ZNIKAJĄCYCH PLIKÓW (Limit zwiększony do 100 MB)
const io = new Server(server, {
    maxHttpBufferSize: 1e8 
});

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
    console.log('Nowy użytkownik połączony');

    socket.on('join', (username) => {
        socket.username = username;
        socket.broadcast.emit('system message', `${username} dołączył do serwera.`);
    });

    socket.on('chat message', (msg) => {
        io.emit('chat message', {
            username: socket.username,
            text: msg,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
    });

    socket.on('disconnect', () => {
        if (socket.username) {
            io.emit('system message', `${socket.username} opuścił serwer.`);
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Serwer działa na http://localhost:${PORT}`);
});