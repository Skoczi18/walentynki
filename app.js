const CONFIG = {
  defaultName: "Laura",
  introTitle: "Witamy w aplikacji Walentynka 1.0",
  introDetected: "Wykryto: Najpiękniejsza osoba na świecie ✅",
  questionHeader: (name) => `${name}, mam jedno ważne pytanie 💘`,
  questionText: "Czy zostaniesz moją Walentynką?",
  yesLabel: "TAK 💞",
  noLabel: "NIE 🙈",
  introDelayMs: 2300,
  detectedPauseMs: 1400,
  yesScaleStep: 0.5,
  yesScaleMax: 3.2,
  yesScaleBoost: 0.6,
  confettiDurationMs: 2600,
  noMessages: [
    "Ups… nie udało się trafić 😅",
    "Oj, nie tym razem 🙈",
    "Spróbuj jeszcze raz… jeśli potrafisz 😌",
    "Chyba jednak nie masz wyboru 😏",
    "Przycisk ‘NIE’ jest dziś wyjątkowo nieśmiały 😳",
    "To było blisko… ale jednak nie 😄",
    "‘NIE’ robi unik jak mistrz 🥷",
    "Ładna próba! Ale serduszko mówi ‘TAK’ 💗",
    "System odrzucił odpowiedź: ‘NIE’ ❌",
    "Ojej… palec zjechał w złą stronę 😉"
  ]
};

const state = {
  screen: "intro",
  yesScale: 1,
  timers: [],
  typewriterToken: null,
  lastMessage: null,
  noPosition: { x: 0, y: 0 },
  yesMaxReached: false,
  noToggleTimer: null
};

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const name = getNameFromUrl();

const contentEl = document.getElementById("content");
const cardEl = document.getElementById("card");

const hearts = initHeartsCanvas();
const confetti = initConfettiCanvas();

startIntro();

function getNameFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("name");
  const cleaned = raw ? raw.replace(/[<>]/g, "").trim() : "";
  return cleaned || CONFIG.defaultName;
}

function startIntro() {
  setScreen("intro");
  state.timers.push(
    setTimeout(() => {
      setScreen("detected");
      state.timers.push(setTimeout(() => setScreen("question"), CONFIG.detectedPauseMs));
    }, CONFIG.introDelayMs)
  );
}

function setScreen(next) {
  clearTimers();
  stopTypewriter();
  stopNoToggle();
  state.screen = next;
  render();
}

function clearTimers() {
  state.timers.forEach((id) => clearTimeout(id));
  state.timers = [];
}

function render() {
  if (state.screen === "intro") {
    contentEl.innerHTML = renderIntro(CONFIG.introTitle);
  } else if (state.screen === "detected") {
    contentEl.innerHTML = renderIntro(CONFIG.introDetected, true);
  } else if (state.screen === "question") {
    contentEl.innerHTML = renderQuestion();
    setupQuestionInteractions();
  } else if (state.screen === "success") {
    contentEl.innerHTML = renderSuccess();
    setupSuccessInteractions();
  }

  contentEl.classList.remove("screen");
  void contentEl.offsetWidth;
  contentEl.classList.add("screen");
}

function renderIntro(title, showDetected = false) {
  return `
    <div class="screen">
      <h1>${title}</h1>
      <p>${showDetected ? "" : "Ładowanie romantycznego protokołu..."}</p>
      <div class="loading"><span></span></div>
    </div>
  `;
}

function renderQuestion() {
  return `
    <div class="screen">
      <h1>${CONFIG.questionHeader(name)}</h1>
      <div class="typewriter" id="typewriter" aria-live="polite"></div>
      <div class="actions" id="actions">
        <button class="btn btn-yes" id="yesBtn" aria-label="Tak">${CONFIG.yesLabel}</button>
        <button class="btn btn-no" id="noBtn" aria-label="Nie">${CONFIG.noLabel}</button>
      </div>
    </div>
  `;
}

function renderSuccess() {
  return `
    <div class="screen">
      <h1>Udało się 💖</h1>
      <div class="result">
        <p>System zarejestrował odpowiedź: TAK 💞</p>
        <p>${name}, oznacza to jedno:<br>14 lutego - randka walentynkowa 😌</p>
        <p>Dodaj wpis do kalendarza</p>
        <p>Reszta… wkrótce 😉</p>
      </div>
      <div class="calendar">
        <button class="calendar-btn" id="calendarBtn" type="button">📅 Dodaj wpis do kalendarza</button>
        <span class="calendar-status" id="calendarStatus"></span>
      </div>
    </div>
  `;
}

function setupQuestionInteractions() {
  const typewriterEl = document.getElementById("typewriter");
  startTypewriter(CONFIG.questionText, typewriterEl);

  const yesBtn = document.getElementById("yesBtn");
  const noBtn = document.getElementById("noBtn");
  const actionsEl = document.getElementById("actions");

  yesBtn.style.setProperty("--yes-scale", state.yesScale.toFixed(2));

  noBtn.addEventListener("click", (event) => {
    event.preventDefault();
    const msg = pickMessage();
    showNoMessageOnce(noBtn, msg);
    bumpYes(yesBtn);
    noBtn.classList.remove("shake-no");
    void noBtn.offsetWidth;
    noBtn.classList.add("shake-no");
  });

  yesBtn.addEventListener("click", () => {
    setScreen("success");
    cardEl.classList.add("highlight");
    yesBtn.classList.add("success");
    startConfetti();
  }, { once: true });

  requestAnimationFrame(() => positionNoButton(actionsEl, noBtn));
}

function setupSuccessInteractions() {
  const btn = document.getElementById("calendarBtn");
  const status = document.getElementById("calendarStatus");
  if (!btn) return;

  btn.addEventListener("click", () => {
    const content = generateIcs({
      summary: "Randka walentynkowa 💘",
      description: "Walentynkowa randka z Twoim chłopakiem 💘",
      dateStart: "20260214",
      dateEnd: "20260215"
    });
    downloadIcs("Randka_walentynkowa.ics", content);
    btn.textContent = "✅ Gotowe";
    btn.disabled = true;
    if (status) status.textContent = "✅ Dodano / Pobieranie rozpoczęte";
  }, { once: true });
}

function positionNoButton(container, noBtn) {
  const rect = container.getBoundingClientRect();
  const btnRect = noBtn.getBoundingClientRect();
  const x = rect.width * 0.7 - btnRect.width / 2;
  const y = rect.height * 0.5 - btnRect.height / 2;
  state.noPosition = { x, y };
  noBtn.style.position = "absolute";
  noBtn.style.left = "0";
  noBtn.style.top = "0";
  noBtn.style.setProperty("--no-x", `${x}px`);
  noBtn.style.setProperty("--no-y", `${y}px`);
}

function bumpYes(yesBtn) {
  state.yesScale = Math.min(CONFIG.yesScaleMax, state.yesScale + CONFIG.yesScaleStep);
  yesBtn.style.setProperty("--yes-scale", state.yesScale.toFixed(2));
  yesBtn.classList.remove("pulse");
  if (state.yesScale >= CONFIG.yesScaleMax) {
    yesBtn.classList.add("shake");
    if (!state.yesMaxReached) {
      state.yesMaxReached = true;
      const noBtn = document.getElementById("noBtn");
      if (noBtn) {
        noBtn.classList.add("puff");
        noBtn.disabled = true;
      }
      const boosted = CONFIG.yesScaleMax + CONFIG.yesScaleBoost;
      state.yesScale = boosted;
      yesBtn.style.setProperty("--yes-scale", state.yesScale.toFixed(2));
      yesBtn.classList.add("center");
    }
  }
  void yesBtn.offsetWidth;
  yesBtn.classList.add("pulse");
}

function pickMessage() {
  const candidates = CONFIG.noMessages.filter((m) => m !== state.lastMessage);
  const list = candidates.length ? candidates : CONFIG.noMessages;
  const msg = list[Math.floor(Math.random() * list.length)];
  state.lastMessage = msg;
  return msg;
}

function showNoMessageOnce(noBtn, message) {
  stopNoToggle();
  noBtn.textContent = message;
  state.noToggleTimer = setTimeout(() => {
    noBtn.textContent = CONFIG.noLabel;
    state.noToggleTimer = null;
  }, 2000);
}

function stopNoToggle() {
  if (state.noToggleTimer) {
    clearTimeout(state.noToggleTimer);
    state.noToggleTimer = null;
  }
}

function generateIcs({ summary, description, dateStart, dateEnd }) {
  const uid = `walentynka-${Date.now()}@walentynka`;
  const dtstamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Walentynka App//PL",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;VALUE=DATE:${dateStart}`,
    `DTEND;VALUE=DATE:${dateEnd}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
}

function downloadIcs(filename, content) {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function isTouchDevice() {
  return window.matchMedia("(pointer: coarse)").matches;
}

function startTypewriter(text, el) {
  const token = { active: true };
  state.typewriterToken = token;
  el.innerHTML = "";

  const textNode = document.createElement("span");
  const cursor = document.createElement("span");
  cursor.className = "cursor";
  cursor.textContent = " ";
  el.appendChild(textNode);
  el.appendChild(cursor);

  let index = 0;
  let last = 0;
  const speed = 34;

  const tick = (t) => {
    if (!token.active) return;
    if (t - last > speed) {
      textNode.textContent = text.slice(0, index + 1);
      index += 1;
      last = t;
    }
    if (index <= text.length) {
      requestAnimationFrame(tick);
    }
  };

  requestAnimationFrame(tick);
}

function stopTypewriter() {
  if (state.typewriterToken) {
    state.typewriterToken.active = false;
    state.typewriterToken = null;
  }
}

function initHeartsCanvas() {
  const canvas = document.getElementById("hearts");
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let hearts = [];
  let rafId = null;

  const getCount = () => {
    if (prefersReducedMotion) return 0;
    return window.innerWidth < 520 ? 25 : 40;
  };

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hearts = Array.from({ length: getCount() }, () => createHeart(true));
    draw();
  };

  const createHeart = (randomY) => ({
    x: Math.random() * width,
    y: randomY ? Math.random() * height : height + Math.random() * height * 0.2,
    size: 8 + Math.random() * 12,
    speed: 0.4 + Math.random() * 0.9,
    drift: -0.6 + Math.random() * 1.2,
    alpha: 0.45 + Math.random() * 0.4,
    rot: Math.random() * Math.PI
  });

  const drawHeart = (x, y, size, rot, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(255, 90, 140, 0.9)";
    ctx.beginPath();
    ctx.moveTo(0, -size / 2);
    ctx.bezierCurveTo(size / 2, -size, size, -size / 4, 0, size / 2);
    ctx.bezierCurveTo(-size, -size / 4, -size / 2, -size, 0, -size / 2);
    ctx.fill();
    ctx.restore();
  };

  const update = () => {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < hearts.length; i += 1) {
      const h = hearts[i];
      h.y -= h.speed;
      h.x += h.drift * 0.4;
      h.rot += 0.005;
      if (h.y < -20) {
        h.y = height + Math.random() * 60;
        h.x = Math.random() * width;
      }
      drawHeart(h.x, h.y, h.size, h.rot, h.alpha);
    }
  };

  const draw = () => {
    if (prefersReducedMotion) {
      ctx.clearRect(0, 0, width, height);
      hearts.forEach((h) => drawHeart(h.x, h.y, h.size, h.rot, h.alpha));
      return;
    }
    update();
    rafId = requestAnimationFrame(draw);
  };

  window.addEventListener("resize", resize);
  resize();

  return { stop: () => cancelAnimationFrame(rafId) };
}

function initConfettiCanvas() {
  const canvas = document.getElementById("confetti");
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let particles = [];
  let rafId = null;

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const colors = ["#ff4d8d", "#ffd1e1", "#fbe2ff", "#ffb3d0", "#ff7ab3"];

  const spawn = (count) => {
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: -20 - Math.random() * height,
      r: 3 + Math.random() * 5,
      vx: -2 + Math.random() * 4,
      vy: 2 + Math.random() * 5,
      a: Math.random() * Math.PI * 2,
      va: -0.15 + Math.random() * 0.3,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
  };

  const tick = (t0) => {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.a += p.va;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.r, -p.r, p.r * 2.2, p.r * 1.2);
      ctx.restore();
    }
    particles = particles.filter((p) => p.y < height + 40);
    if (performance.now() - t0 < CONFIG.confettiDurationMs) {
      rafId = requestAnimationFrame(() => tick(t0));
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  };

  window.addEventListener("resize", resize);
  resize();

  return {
    start() {
      cancelAnimationFrame(rafId);
      spawn(180);
      tick(performance.now());
    }
  };
}

function startConfetti() {
  if (prefersReducedMotion) return;
  confetti.start();
}

window.addEventListener("resize", () => {
  if (state.screen === "question") {
    const noBtn = document.getElementById("noBtn");
    const actionsEl = document.getElementById("actions");
    if (noBtn && actionsEl) positionNoButton(actionsEl, noBtn);
  }
});
