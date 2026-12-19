const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.AI_MODEL || "gpt-4.1-mini";
const PUBLIC = path.join(__dirname, "public");

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "POST" && url.pathname === "/api/chat") {
    if (!API_KEY) {
      res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
      return res.end(JSON.stringify({ error: "Сервер ещё не подключён к ИИ. Добавьте OPENAI_API_KEY в переменные окружения." }));
    }
    let raw = "";
    req.on("data", chunk => { raw += chunk; if (raw.length > 100000) req.destroy(); });
    req.on("end", async () => {
      try {
        const body = JSON.parse(raw || "{}");
        const messages = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
        const input = messages
          .filter(m => ["user", "assistant"].includes(m.role) && typeof m.content === "string")
          .map(m => ({ role: m.role, content: m.content.slice(0, 8000) }));
        if (!input.length || input[input.length - 1].role !== "user") {
          res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
          return res.end(JSON.stringify({ error: "Напишите сообщение." }));
        }
        const response = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: { "Authorization": `Bearer ${API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: MODEL,
            instructions: "Ты ISKO AI — дружелюбный, полезный универсальный ИИ-помощник. Отвечай ясно и на языке пользователя. Если не уверен — честно скажи об этом.",
            input
          })
        });
        const data = await response.json();
        if (!response.ok) {
          res.writeHead(response.status, { "Content-Type": "application/json; charset=utf-8" });
          return res.end(JSON.stringify({ error: data.error?.message || "Ошибка сервиса ИИ." }));
        }
        const answer = data.output?.flatMap(item => item.content || [])
          .filter(part => part.type === "output_text")
          .map(part => part.text).join("\n") || "Не удалось получить ответ.";
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ answer }));
      } catch (e) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "Не удалось обработать запрос. Попробуйте ещё раз." }));
      }
    });
    return;
  }

  const requested = url.pathname === "/" ? "index.html" : url.pathname.replace(/^\/+/, "");
  const file = path.normalize(path.join(PUBLIC, requested));
  if (!file.startsWith(PUBLIC)) {
    res.writeHead(403); return res.end("Forbidden");
  }
  fs.readFile(file, (err, content) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    const type = file.endsWith(".css") ? "text/css" : file.endsWith(".js") ? "text/javascript" : "text/html";
    res.writeHead(200, { "Content-Type": `${type}; charset=utf-8` });
    res.end(content);
  });
});

server.listen(PORT, () => console.log(`ISKO AI запущен: http://localhost:${PORT}`));