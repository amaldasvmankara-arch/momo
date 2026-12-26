// MOMO's replies. DEMO ONLY: simple word matching, no AI, no internet, no keys.
// A real provider later only needs: AIProvider.getReply(messages, persona) -> Promise<string>
const AIProvider = (() => {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // [name, pattern, Hinglish replies, English replies]. Order matters: first match wins.
  const intents = [
    ["crisis", /suicid|kill myself|end my life|self.?harm|hurt myself|want to die|marna chah|mar ja(na|u)|jeena nahi|khud ko (hurt|nuksan)/,
      ["{u}, yeh baat important hai aur main sirf ek demo app hoon. Please abhi kisi bharose wale bade ya dost ko batao aur akele mat raho. Agar khatra abhi hai to emergency number par call karo (India mein 112, ya Tele-MANAS 14416)."],
      ["{u}, this matters, and I am only a demo app. Please tell an adult or friend you trust right now and don't stay alone. If you are in danger, call your local emergency number (in India 112, or Tele-MANAS 14416)."]],
    ["sad", /\b(sad|udaas|dukhi|cry|rona|ro raha|alone|akela|akeli|hurt|bura lag|low)\b/,
      ["Aww {u}... idhar aao. Jo bhi hai, aaram se batao, main sun rahi hoon.", "Dil bhaari hai na, {u}? Koi jaldi nahi. Kya hua?"],
      ["Oh {u}. Take your time, I'm listening. What happened?", "That sounds heavy, {u}. Which part hurts the most?"]],
    ["stress", /stress|tension|anxi|worried|pareshan|exam|pressure|dar lag/,
      ["{u}, ek lambi saans lo. Sab ek saath nahi karna. Sabse pehla chhota step kya hai?", "Tension ko thoda side mein bithate hain. Batao, sabse zyada kya pareshan kar raha hai?"],
      ["Breathe with me, {u}. Not everything at once. What's the smallest first step?"]],
    ["tired", /tired|thak|sleep|neend|so ja|good night/,
      ["Kaafi thak gaye ho, {u}. Thoda pani, thoda aaram. Duniya kal bhi wahin milegi."],
      ["You sound worn out, {u}. Rest a little. The world will keep till morning."]],
    ["happy", /happy|khush|great|awesome|mast|badhiya|excited|yay/,
      ["Arre waah {u}! Yeh wali energy pasand aayi. Poori kahani sunao."],
      ["Oh, I like this mood, {u}. Tell me everything."]],
    ["bored", /bore|joke|mazak|hasao|funny/,
      ["Ek joke: phone ne charger se kaha, tumhare bina meri zindagi 1% hai.", "Bore ho? Chalo, aaj ki sabse ajeeb baat batao. Main judge banungi."],
      ["My phone told its charger: without you I'm at 1%.", "Bored? Tell me the oddest thing from today. I'll be the judge."]],
    ["identity", /who are you|tum kaun|aap kaun|your name|naam kya|are you (real|ai|human)/,
      ["Main {m} hoon. Abhi demo mode mein, pehle se likhe replies wali, real AI nahi. Par mysterious poori hoon."],
      ["I'm {m}, in demo mode: pre-written replies, not real AI. Still mysterious, though."]],
    ["how", /how are you|kaise ho|kaisi ho|kya haal|wassup|what'?s up/,
      ["Shaant, thodi si curious. Tum batao {u}, din kaisa gaya?"],
      ["Calm, and a little curious. How was your day, {u}?"]],
    ["thanks", /thank|shukriya/,
      ["Itni formality, {u}? Chalo, accept kar liya."], ["So polite, {u}. Accepted."]],
    ["bye", /\b(bye|alvida|see you|chalta|chalti)\b/,
      ["Theek hai {u}, apna khayal rakhna."], ["Take care of yourself, {u}."]],
    ["hello", /^\s*(hi+|hello|hey+|namaste|yo)\b/,
      ["Hey {u}. Aa gaye? Batao, aaj mann mein kya chal raha hai?"], ["Hey {u}. What's on your mind today?"]]
  ];
  const fallback = [
    ["Hmm, interesting. Thoda aur batao, {u}.", "Acha... aur phir kya hua?", "Main sun rahi hoon. Tumhe iske baare mein kaisa lag raha hai?"],
    ["Hmm, interesting. Tell me more, {u}.", "I see. And then what happened?", "I'm listening. How do you feel about it?"]
  ];
  const extra = {
    playful: ["Waise, mujhe poori story chahiye.", "Chai aur gossip, dono ready samjho."],
    witty: ["Mera dimaag demo hai, par andaaz premium.", "Note kar liya, invisible diary mein."]
  };
  const extraEn = {
    playful: ["I want the full story, by the way.", "Consider the chai and gossip ready."],
    witty: ["Demo brain, premium style.", "Noted in my invisible diary."]
  };
  const hindi = /\b(hai|hoon|hu|nahi|kya|kaise|kaisi|mera|meri|mujhe|tum|aap|raha|rahi|aaj|bahut|kyu|kyun|yaar|acha|haan|ho|gaya|lag)\b/;
  const english = /\b(i|i'm|am|the|you|is|are|my|what|how|feel|want|today|me)\b/;

  async function getReply(messages, persona) {
    const text = messages[messages.length - 1].t.toLowerCase().trim();
    if (text === "/error") throw new Error("Test error: the reply failed. Your message is safe, edit it and send again.");
    await new Promise(r => setTimeout(r, 700));
    const en = english.test(text) && !hindi.test(text);
    const hit = intents.find(i => i[1].test(text));
    let reply = hit ? pick(hit[en ? 3 : 2]) : pick(fallback[en ? 1 : 0]);
    const lines = (en ? extraEn : extra)[persona.tone];
    if (lines && (!hit || !["crisis", "sad", "stress"].includes(hit[0]))) reply += " " + pick(lines);
    return reply.replaceAll("{u}", () => persona.user).replaceAll("{m}", () => persona.name);
  }
  return { getReply };
})();
