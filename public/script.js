const socket = io();

const startBtn = document.getElementById('start-btn');
const landingScreen = document.getElementById('landing-screen');
const appContainer = document.getElementById('app-container');
const messagesContainer = document.getElementById('messages');
const chatForm = document.getElementById('chat-form');
const messageInput = document.getElementById('message-input');

let username = "";

// Płynne przejście 120fps
startBtn.addEventListener('click', () => {
    username = prompt("Podaj swój nick:") || "User";
    
    // Dodajemy klasę animacji wyjścia
    landingScreen.classList.add('exit-blur');
    
    setTimeout(() => {
        landingScreen.style.display = 'none';
        appContainer.classList.remove('hidden');
        socket.emit('join', username);
    }, 800);
});

chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (messageInput.value.trim()) {
        socket.emit('chat message', messageInput.value);
        messageInput.value = '';
    }
});

socket.on('chat message', (data) => {
    const div = document.createElement('div');
    div.style.padding = "15px 25px";
    div.style.background = "rgba(255,255,255,0.05)";
    div.style.borderRadius = "20px";
    div.style.alignSelf = "flex-start";
    div.style.animation = "fadeIn 0.5s ease-out forwards";
    div.innerHTML = `<b style="color: var(--cyan-glow)">${data.username}:</b> ${data.text}`;
    messagesContainer.appendChild(div);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
});

// Prosta animacja pojawiania się wiadomości
const style = document.createElement('style');
style.innerHTML = `
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); filter: blur(10px); }
        to { opacity: 1; transform: translateY(0); filter: blur(0); }
    }
`;
document.head.appendChild(style);