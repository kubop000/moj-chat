const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);

// Limit plików zwiększony do 100 MB
const io = new Server(server, {
    maxHttpBufferSize: 1e8 
});

app.use(express.static(path.join(__dirname, 'public')));

// Pamięć czatu (historia)
let chatHistory = [];

io.on('connection', (socket) => {
    socket.on('join', (username) => {
        socket.username = username;
        // Wysyłamy historię po dołączeniu
        socket.emit('chat history', chatHistory);
        socket.broadcast.emit('system message', `${username} dołączył do serwera.`);
    });

    socket.on('chat message', (msg) => {
        const messageData = {
            username: socket.username,
            text: msg,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        
        // Zapis do historii
        chatHistory.push(messageData);
        if(chatHistory.length > 100) chatHistory.shift();
        
        io.emit('chat message', messageData);
    });

    // Konwerter YouTube
    socket.on('convert yt', async (url) => {
        try {
            io.emit('system message', `⏳ ${socket.username} zlecił konwersję wideo z YouTube...`);
            
            const response = await fetch('https://api.cobalt.tools/api/json', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ url: url, vQuality: '1080' })
            });
            
            const data = await response.json();
            
            if (data.url) {
                const messageData = {
                    username: '🤖 System YT',
                    text: { isFile: true, name: 'Pobierz_Wideo_1080p.mp4', type: 'video/mp4', data: data.url },
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
                
                chatHistory.push(messageData);
                if(chatHistory.length > 100) chatHistory.shift();
                
                io.emit('chat message', messageData);
                socket.emit('yt success');
            } else {
                socket.emit('system message', `❌ Błąd konwersji. Upewnij się, że link jest poprawny.`);
                socket.emit('yt error');
            }
        } catch (error) {
            console.error(error);
            socket.emit('system message', `❌ Błąd serwera API. Spróbuj ponownie później.`);
            socket.emit('yt error');
        }
    });

    socket.on('disconnect', () => {
        if (socket.username) {
            io.emit('system message', `${socket.username} opuścił serwer.`);
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Serwer działa na port ${PORT}`);
});
