const form = document.getElementById("chatForm");
const promptInput = document.getElementById("prompt");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const newChatBtn = document.getElementById("newChat");
const clearBtn = document.getElementById("clearBtn");
const history = document.getElementById("history");

let chats = [];
let currentChat = [];

function addMessage(text, sender) {
  const message = document.createElement("div");

  message.style.cssText = `
    padding: 15px;
    margin: 12px 0;
    border-radius: 14px;
    line-height: 1.6;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: ${sender === "user" ? "#202c48" : "#111c30"};
    border: 1px solid #344360;
    color: #eaf0ff;
  `;

  message.textContent = text;
  messages.appendChild(message);

  messages.scrollTop = messages.scrollHeight;
}

async function sendMessage(text) {
  if (!text.trim()) return;

  welcome.style.display = "none";

  addMessage(text, "user");
  currentChat.push({ role: "user", content: text });

  promptInput.value = "";

  const loading = document.createElement("div");
  loading.textContent = "ISKO AI думает...";
  loading.style.color = "#a995ff";
  loading.style.padding = "12px";
  messages.appendChild(loading);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages: currentChat
      })
    });

    if (!response.ok) {
      throw new Error("Сервер недоступен");
    }

    const data = await response.json();

    loading.remove();

    const answer = data.reply || data.message || "Не удалось получить ответ.";

    addMessage(answer, "ai");
    currentChat.push({ role: "assistant", content: answer });

  } catch (error) {
    loading.remove();

    addMessage(
      "Пока я не подключён к серверу искусственного интеллекта. Скоро заработаю! 🚀",
      "ai"
    );
  }

  updateHistory();
}

form.addEventListener("submit", function(event) {
  event.preventDefault();
  sendMessage(promptInput.value);
});

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    sendMessage(button.dataset.prompt);
  });
});

function startNewChat() {
  if (currentChat.length > 0) {
    chats.push([...currentChat]);
  }

  currentChat = [];
  messages.innerHTML = "";
  welcome.style.display = "block";
}

newChatBtn.addEventListener("click", startNewChat);

clearBtn.addEventListener("click", () => {
  currentChat = [];
  messages.innerHTML = "";
  welcome.style.display = "block";
});

function updateHistory() {
  history.innerHTML = "";

  chats.forEach((chat, index) => {
    const item = document.createElement("button");

    item.textContent = "💬 " +
      (chat[0]?.content || "Новый чат").slice(0, 22);

    item.style.cssText = `
      display:block;
      width:100%;
      padding:12px;
      margin:5px 0;
      background:#111c30;
      border:1px solid #263650;
      color:white;
      border-radius:10px;
      text-align:left;
    `;

    item.addEventListener("click", () => {
      currentChat = [...chat];
      messages.innerHTML = "";
      welcome.style.display = "none";

      currentChat.forEach(message => {
        addMessage(
          message.content,
          message.role === "user" ? "user" : "ai"
        );
      });
    });

    history.appendChild(item);
  });
}

const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");

menuBtn?.addEventListener("click", () => {
  sidebar.style.display =
    sidebar.style.display === "flex" ? "none" : "flex";
});

console.log("ISKO AI запущен!");
