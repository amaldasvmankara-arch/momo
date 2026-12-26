const KEY = "momo-v1";
const DEFAULTS = { name: "MOMO", user: "Kiro", tone: "calm",
  story: "Calm, caring, gentle and comforting. Slightly playful and witty, emotionally understanding, quietly mysterious. Speaks natural Hinglish, understands English. Never robotic or formal." };
const $ = id => document.getElementById(id);
const newChat = () => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2), title: "New chat", messages: [] });

function valid(d) {
  return d && d.persona && Array.isArray(d.chats) && d.chats.every(c => c && typeof c.id === "string" &&
    Array.isArray(c.messages) && c.messages.every(m => m && typeof m.t === "string"));
}
let data, busy = false;
try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!valid(data)) data = { persona: { ...DEFAULTS }, chats: [], current: "" };

const current = () => data.chats.find(c => c.id === data.current);
function ensureChat() {
  if (current()) return;
  if (!data.chats.length) data.chats.push(newChat());
  data.current = data.chats[0].id;
}
function store() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { showError("Could not save. Phone storage may be full or blocked."); }
}
function showError(text) { $("error").textContent = text || ""; $("error").hidden = !text; }
function bubble(cls, text) {
  const p = document.createElement("p");
  p.className = cls; p.textContent = text;
  $("log").append(p);
}
function render() {
  const chat = current();
  $("title").textContent = data.persona.name;
  $("log").textContent = "";
  if (!chat.messages.length) bubble("empty", "Hi " + data.persona.user + ". Main yahin hoon.");
  chat.messages.forEach(m => bubble("msg " + (m.r === "user" ? "user" : "bot"), m.t));
  if (busy === chat.id) bubble("msg bot typing", data.persona.name + " is typing...");
  $("send").disabled = !!busy;
  $("log").scrollTop = $("log").scrollHeight;
}
function grow() { const i = $("input"); i.style.height = "auto"; i.style.height = i.scrollHeight + 2 + "px"; }

async function send() {
  const text = $("input").value.trim();
  if (!text || busy) return;
  const chat = current(), message = { r: "user", t: text };
  showError(); chat.messages.push(message); busy = chat.id;
  $("input").value = ""; grow(); render();
  try {
    const reply = await AIProvider.getReply(chat.messages, data.persona);
    chat.messages.push({ r: "bot", t: reply });
    if (chat.title === "New chat") chat.title = text.slice(0, 40);
    store();
  } catch (e) {
    chat.messages.splice(chat.messages.indexOf(message), 1);
    data.current = chat.id;
    const later = $("input").value;
    $("input").value = later ? text + "\n" + later : text;
    grow(); showError(e.message);
  }
  busy = false; render();
}

function renderList() {
  $("list").textContent = "";
  data.chats.forEach(c => {
    const li = document.createElement("li"), open = document.createElement("button"), del = document.createElement("button");
    open.textContent = (c.id === data.current ? "• " : "") + c.title;
    open.onclick = () => { data.current = c.id; store(); showError(); render(); $("chats").close(); };
    del.textContent = "Delete";
    del.disabled = busy === c.id;
    del.onclick = () => {
      if (!confirm("Delete this chat?")) return;
      data.chats = data.chats.filter(x => x.id !== c.id);
      ensureChat(); store(); render(); renderList();
    };
    li.append(open, del); $("list").append(li);
  });
}

$("send").onclick = send;
$("input").oninput = grow;
$("openChats").onclick = () => { renderList(); $("chats").showModal(); };
$("newChat").onclick = () => {
  if (current().messages.length) { const c = newChat(); data.chats.unshift(c); data.current = c.id; store(); }
  showError(); render(); $("chats").close();
};
$("openSettings").onclick = () => {
  const p = data.persona;
  $("sName").value = p.name; $("sUser").value = p.user; $("sTone").value = p.tone; $("sStory").value = p.story;
  $("settings").showModal();
};
$("save").onclick = () => {
  data.persona = { name: $("sName").value.trim() || DEFAULTS.name, user: $("sUser").value.trim() || DEFAULTS.user,
    tone: $("sTone").value, story: $("sStory").value };
  store(); render(); $("settings").close();
};
document.querySelectorAll(".close").forEach(b => b.onclick = () => b.closest("dialog").close());
$("backup").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
  a.download = "momo-backup.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("restore").onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (!valid(d)) throw 0;
    if (confirm("Replace current chats and settings with this backup?")) {
      data = d; data.persona = { ...DEFAULTS, ...d.persona };
      ensureChat(); store(); render(); $("settings").close();
    }
  } catch (err) { alert("This is not a valid MOMO backup file."); }
  e.target.value = "";
};

ensureChat(); render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
