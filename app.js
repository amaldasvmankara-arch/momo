const KEY = "momo-v1";
const DEFAULTS = { name: "MOMO", user: "Kiro", tone: "calm", story: "Calm, caring, gentle and comforting. Slightly playful and witty, emotionally understanding, quietly mysterious. Speaks natural Hinglish, understands English. Never robotic or formal." };
const DEFAULT_THEME = { color: "#76243d", saturation: 62, lightness: 25, accent: "#c58b9b", blur: 18, alpha: 20 };
const $ = id => document.getElementById(id);
const newChat = () => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2), title: "New chat", messages: [], pinned: false });
function valid(d) { return d && d.persona && Array.isArray(d.chats) && d.chats.every(c => c && typeof c.id === "string" && Array.isArray(c.messages) && c.messages.every(m => m && typeof m.t === "string")); }
let data, busy = false;
try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!valid(data)) data = { persona: { ...DEFAULTS }, chats: [], current: "", theme: { ...DEFAULT_THEME } };
data.persona = { ...DEFAULTS, ...(data.persona || {}) };
data.theme = { ...DEFAULT_THEME, ...(data.theme || {}) };
data.chats.forEach(c => { if (typeof c.pinned !== "boolean") c.pinned = false; });
const current = () => data.chats.find(c => c.id === data.current);
function ensureChat() { if (current()) return; if (!data.chats.length) data.chats.push(newChat()); data.current = data.chats[0].id; }
function store() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { showError("Could not save. Phone storage may be full or blocked."); } }
function showError(text) { $("error").textContent = text || ""; $("error").hidden = !text; }
function bubble(cls, text) { const p = document.createElement("p"); p.className = cls; p.textContent = text; $("log").append(p); }
function render() {
  const chat = current(); $("title").textContent = data.persona.name; $("log").textContent = "";
  if (!chat.messages.length) { const p = document.createElement("p"); p.className = "empty"; p.innerHTML = `<strong>Hey, ${escapeHTML(data.persona.user)}.</strong><span>I'm here. What's on your mind today?</span>`; $("log").append(p); }
  chat.messages.forEach(m => bubble("msg " + (m.r === "user" ? "user" : "bot"), m.t));
  if (busy === chat.id) bubble("msg bot typing", data.persona.name + " is typing...");
  $("send").disabled = !!busy; $("log").scrollTop = $("log").scrollHeight;
}
function escapeHTML(s) { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function grow() { const i = $("input"); i.style.height = "auto"; i.style.height = Math.min(i.scrollHeight, 120) + "px"; }
async function send() {
  const text = $("input").value.trim(); if (!text || busy) return;
  const chat = current(), message = { r: "user", t: text }; showError(); chat.messages.push(message); busy = chat.id; $("input").value = ""; grow(); render();
  try { const reply = await AIProvider.getReply(chat.messages, data.persona); chat.messages.push({ r: "bot", t: reply }); if (chat.title === "New chat") chat.title = text.slice(0, 40); store(); }
  catch (e) { chat.messages.splice(chat.messages.indexOf(message), 1); data.current = chat.id; $("input").value = text; grow(); showError(e.message); }
  busy = false; render();
}
function openDialog(id) { $(id).showModal(); }
function createChat() { if (current().messages.length) { const c = newChat(); data.chats.unshift(c); data.current = c.id; store(); } showError(); render(); $("menuDialog").close(); $("chats").close(); }
function chatButton(chat) {
  const row = document.createElement("div"); row.className = "chat-item";
  const open = document.createElement("button"); open.className = "chat-open"; open.textContent = (chat.id === data.current ? "● " : "") + chat.title;
  const meta = document.createElement("small"); meta.textContent = chat.messages.length ? `${chat.messages.length} messages` : "No messages yet"; open.append(meta);
  open.onclick = () => { data.current = chat.id; store(); showError(); render(); $("chats").close(); };
  const tools = document.createElement("div"); tools.className = "chat-tools";
  const pin = document.createElement("button"); pin.className = chat.pinned ? "is-pinned" : ""; pin.textContent = chat.pinned ? "★" : "☆"; pin.title = chat.pinned ? "Unpin chat" : "Pin chat"; pin.onclick = () => { chat.pinned = !chat.pinned; store(); renderList(); };
  const del = document.createElement("button"); del.textContent = "⋯"; del.title = "Delete chat"; del.onclick = () => { if (!confirm("Delete this chat?")) return; data.chats = data.chats.filter(x => x.id !== chat.id); ensureChat(); store(); render(); renderList(); };
  tools.append(pin, del); row.append(open, tools); return row;
}
function renderList() {
  const query = $("chatSearch").value.trim().toLowerCase(); const chats = data.chats.filter(c => c.title.toLowerCase().includes(query));
  $("list").textContent = ""; $("pinnedList").textContent = "";
  const pinned = chats.filter(c => c.pinned), regular = chats.filter(c => !c.pinned);
  pinned.forEach(c => $("pinnedList").append(chatButton(c))); regular.forEach(c => $("list").append(chatButton(c)));
  if (!pinned.length) $("pinnedList").innerHTML = '<p class="chat-empty">No pinned chats yet. Tap ☆ on a chat to pin it.</p>';
  if (!regular.length) $("list").innerHTML = '<p class="chat-empty">No other chats found.</p>';
}
function hexToRgb(hex) { const v = hex.replace("#", ""); return { r: parseInt(v.slice(0,2),16), g: parseInt(v.slice(2,4),16), b: parseInt(v.slice(4,6),16) }; }
function rgbToHsl({r,g,b}) { r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;let h=0,s=0,l=(max+min)/2;if(d){s=d/(1-Math.abs(2*l-1));switch(max){case r:h=((g-b)/d)%6;break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;if(h<0)h+=360;}return {h,s:s*100,l:l*100}; }
function hslToHex(h,s,l) { s/=100;l/=100;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;let r=0,g=0,b=0;if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}return "#"+[r,g,b].map(v=>Math.round((v+m)*255).toString(16).padStart(2,"0")).join(""); }
function applyTheme() {
  const t=data.theme, hsl=rgbToHsl(hexToRgb(t.color)); const base=hslToHex(hsl.h,Number(t.saturation),Number(t.lightness)); const rgb=hexToRgb(base);
  const root=document.documentElement; root.style.setProperty("--base",base); root.style.setProperty("--base-rgb",`${rgb.r},${rgb.g},${rgb.b}`); root.style.setProperty("--accent",t.accent); root.style.setProperty("--blur",`${t.blur}px`); root.style.setProperty("--glass-alpha",Number(t.alpha)/100); root.style.setProperty("--glass",`rgba(${Math.round(rgb.r*.8)},${Math.round(rgb.g*.8)},${Math.round(rgb.b*.8)},${Number(t.alpha)/100})`); root.style.setProperty("--mine",hslToHex(hsl.h,Math.min(100,Number(t.saturation)+12),Math.min(48,Number(t.lightness)+10))); const meta=document.querySelector('meta[name="theme-color"]'); if(meta) meta.setAttribute("content",base);
  $("blurValue").textContent=t.blur;
}
function syncThemeControls() { const t=data.theme; $("themeColor").value=t.color; $("themeSaturation").value=t.saturation; $("themeLightness").value=t.lightness; $("accentColor").value=t.accent; $("glassBlur").value=t.blur; $("glassAlpha").value=t.alpha; applyTheme(); }
function readThemeControls() { data.theme={color:$("themeColor").value,saturation:Number($("themeSaturation").value),lightness:Number($("themeLightness").value),accent:$("accentColor").value,blur:Number($("glassBlur").value),alpha:Number($("glassAlpha").value)}; applyTheme(); }
function loadSettings() { const p=data.persona; $("sName").value=p.name; $("sUser").value=p.user; $("sTone").value=p.tone; $("sStory").value=p.story; syncThemeControls(); }
$("send").onclick=send; $("input").oninput=grow; $("input").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}};
$("openMenu").onclick=()=>openDialog("menuDialog"); $("openChats").onclick=()=>{renderList();openDialog("chats");}; $("newChat").onclick=createChat; $("newChatFromHistory").onclick=createChat; $("menuSettings").onclick=()=>{$("menuDialog").close();loadSettings();openDialog("settings");};
$("openSettings").onclick=()=>{loadSettings();openDialog("settings");}; $("openChats").onclick=()=>{renderList();openDialog("chats");}; $("chatSearch").oninput=renderList;
$("save").onclick=()=>{data.persona={name:$("sName").value.trim()||DEFAULTS.name,user:$("sUser").value.trim()||DEFAULTS.user,tone:$("sTone").value,story:$("sStory").value};store();render();$("settings").close();};
$("saveTheme").onclick=()=>{readThemeControls();store();}; $("resetTheme").onclick=()=>{data.theme={...DEFAULT_THEME};syncThemeControls();store();};
["themeColor","themeSaturation","themeLightness","accentColor","glassBlur","glassAlpha"].forEach(id=>$(id).addEventListener("input",readThemeControls));
document.querySelectorAll(".close").forEach(b=>b.onclick=()=>b.closest("dialog").close());
$("backup").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.download="momo-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);};
$("restore").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const d=JSON.parse(await file.text());if(!valid(d))throw 0;if(confirm("Replace current chats and settings with this backup?")){data=d;data.persona={...DEFAULTS,...d.persona};data.theme={...DEFAULT_THEME,...(d.theme||{})};data.chats.forEach(c=>{if(typeof c.pinned!=="boolean")c.pinned=false;});ensureChat();store();syncThemeControls();render();$("settings").close();}}catch(err){alert("This is not a valid MOMO backup file.");}e.target.value="";};
$("attach").onclick=()=>openDialog("menuDialog");
ensureChat();syncThemeControls();render();if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
