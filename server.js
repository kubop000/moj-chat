const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    maxHttpBufferSize: 1e8 
});

app.use(express.static(path.join(__dirname, 'public')));

// TUTAJ DODAJEMY PAMIĘĆ CZATU (Zapisuje ostatnie 100 wiadomości)
let chatHistory = [];

io.on('connection', (socket) => {
    console.log('Nowy użytkownik połączony');

    socket.on('join', (username) => {
        socket.username = username;
        
        // Kiedy ktoś wchodzi, serwer wysyła mu całą historię!
        socket.emit('chat history', chatHistory);
        
        socket.broadcast.emit('system message', `${username} dołączył do serwera.`);
    });

    socket.on('chat message', (msg) => {
        const messageData = {
            username: socket.username,
            text: msg,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        // Zapisujemy wiadomość do historii
        chatHistory.push(messageData);
        
        // Pilnujemy, żeby pamięć nie wybuchła (trzymamy tylko 100 ostatnich)
        if(chatHistory.length > 100) {
            chatHistory.shift();
        }

        // Wysyłamy do wszystkich
        io.emit('chat message', messageData);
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
