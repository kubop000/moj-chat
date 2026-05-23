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

let chatHistory = [];

io.on('connection', (socket) => {
    console.log('Nowy użytkownik połączony');

    socket.on('join', (username) => {
        socket.username = username;
        socket.emit('chat history', chatHistory);
        socket.broadcast.emit('system message', `${username} dołączył do serwera.`);
    });

    socket.on('chat message', (msg) => {
        const messageData = {
            username: socket.username,
            text: msg,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        chatHistory.push(messageData);
        if(chatHistory.length > 100) chatHistory.shift();
        io.emit('chat message', messageData);
    });

    // ==========================================
    // NOWA FUNKCJA: KONWERTER YOUTUBE (Przez API)
    // ==========================================
    socket.on('convert yt', async (url) => {
        try {
            // Informujemy wszystkich, że system zaczął pracę
            io.emit('system message', `⏳ ${socket.username} zlecił konwersję wideo z YouTube...`);

            // Łączymy się z darmowym API Cobalt (które nie obciąża naszego serwera)
            const response = await fetch('https://api.cobalt.tools/api/json', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    url: url,
                    vQuality: '1080' // Wymuszamy jakość 1080p
                })
            });

            const data = await response.json();

            if (data.url) {
                // Jeśli API zwróciło link do pobrania, wysyłamy go na czat jako plik wideo!
                const messageData = {
                    username: '🤖 System YT',
                    text: {
                        isFile: true,
                        name: 'Pobierz_Wideo_1080p.mp4',
                        type: 'video/mp4',
                        data: data.url
                    },
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
                
                chatHistory.push(messageData);
                if(chatHistory.length > 100) chatHistory.shift();
                
                io.emit('chat message', messageData);
                socket.emit('yt success'); // Dajemy znać frontowi, że się udało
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
    console.log(`Serwer działa na http://localhost:${PORT}`);
});
