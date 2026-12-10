// ChatGPA, the portal's study assistant. Replies arrive through server.js
// (Claude Code session) or agy_server.js (Antigravity).
const chatHistory = [];

function addBubble(who, text) {
  const bubble = element("p", `bubble ${who}`, text);
  $("chat-log").append(bubble);
  $("chat-log").scrollTop = $("chat-log").scrollHeight;
  return bubble;
}

function setChatBusy(busy) {
  for (const el of [$("chat-send"), ...$("chat-suggestions").children]) el.disabled = busy;
}

async function sendToChat(text) {
  addBubble("user", text);
  chatHistory.push({ role: "user", text });
  const bubble = addBubble("assistant", "ChatGPA is thinking...");
  setChatBusy(true);
  try {
    if (location.protocol === "file:") {
      throw new Error("I am asleep. Run \"node server.js\" or \"node agy_server.js\" and open http://localhost:8000 to wake me up.");
    }
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // The server accepts up to 12 messages; an odd count starts on a question.
      body: JSON.stringify({ messages: chatHistory.slice(-11) }),
    });
    if (!response.ok) throw new Error(await response.text());
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let answer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      answer += value;
      bubble.textContent = answer;
      $("chat-log").scrollTop = $("chat-log").scrollHeight;
    }
    chatHistory.push({ role: "assistant", text: answer.slice(0, 2000) });
  } catch (error) {
    chatHistory.pop();
    bubble.classList.add("error");
    bubble.textContent = error instanceof TypeError
      ? "The connection dropped. Is the server still running?" : error.message;
  } finally {
    setChatBusy(false);
  }
}

addBubble("assistant", "Hi, I am ChatGPA. I have read none of the course books, but I am very confident. Which class shall we pass?");

for (const { question } of CHAT_ANSWERS) {
  $("chat-suggestions").append(button(question, () => sendToChat(question)));
}

$("chat-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = $("chat-input").value.trim();
  if (!text || $("chat-send").disabled) return;
  $("chat-input").value = "";
  sendToChat(text);
});
