/*
  Static date page.
  Features:
  - Name via URL: ?name=Anna or ?to=Anna
  - Animated steps and progress
  - Infinite evasive "Nein" button
  - date/time/food selection
  - final summary, countdown, copy button
  - .ics calendar file generation
  - generated share image via Canvas + Web Share API / PNG download fallback
*/

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const state = {
  step: 0,
  name: "",
  selectedDate: "",
  selectedTime: "18:00",
  selectedFood: "",
  noAttempts: 0,
  countdownTimer: null,
  typingTimer: null
};

const steps = [
  "Start",
  "Anfrage",
  "Verarbeitung",
  "Datum",
  "Essen",
  "Bestätigt"
];

const noTexts = [
  "Nein",
  "Nope",
  "Zu langsam",
  "Fast",
  "Nicht heute",
  "404",
  "Weg",
  "Versuch's nochmal",
  "Nein-ish",
  "Button flieht",
  "Nicht klickbar"
];

const noHints = [
  "Hinweis: Der rote Button wirkt heute etwas nervös.",
  "Der Button hat den Standort gewechselt.",
  "Das war knapp. Aber eben nur knapp.",
  "Der Nein-Pfad ist technisch instabil.",
  "Man könnte sagen: Das System bevorzugt Ja.",
  "Der Button bleibt spielbar. Er gibt nur nicht auf.",
  "Weiterklicken erlaubt. Erfolg nicht garantiert."
];

const loadingLines = [
  "Einen sehr seriösen Plan vorbereiten...",
  "Stimmung prüfen...",
  "Essensoptionen sortieren...",
  "Kalenderidee vorbereiten...",
  "Ergebnis: Das sieht nach einem Ja aus."
];

const foodEmoji = {
  "Pizza": "🍕",
  "Sushi": "🍣",
  "Pasta": "🍝",
  "Burger": "🍔",
  "Döner": "🥙",
  "Überraschung": "✨"
};

const els = {
  pageTitle: $("#pageTitle"),
  introHeadline: $("#introHeadline"),
  introText: $("#introText"),
  footerName: $("#footerName"),
  progressLabel: $("#progressLabel"),
  progressPercent: $("#progressPercent"),
  progressBar: $("#progressBar"),
  themeToggle: $("#themeToggle"),
  themeIcon: $("#themeIcon"),
  startBtn: $("#startBtn"),
  yesBtn: $("#yesBtn"),
  noBtn: $("#noBtn"),
  noHint: $("#noHint"),
  buttonArena: $("#buttonArena"),
  loadingLine: $("#loadingLine"),
  checkOne: $("#checkOne"),
  checkTwo: $("#checkTwo"),
  checkThree: $("#checkThree"),
  dateInput: $("#dateInput"),
  timeInput: $("#timeInput"),
  quickDates: $("#quickDates"),
  dateNextBtn: $("#dateNextBtn"),
  foodGrid: $("#foodGrid"),
  finalText: $("#finalText"),
  summaryDate: $("#summaryDate"),
  summaryTime: $("#summaryTime"),
  summaryFood: $("#summaryFood"),
  countdownText: $("#countdownText"),
  shareImageBtn: $("#shareImageBtn"),
  calendarBtn: $("#calendarBtn"),
  copyBtn: $("#copyBtn"),
  restartBtn: $("#restartBtn"),
  toast: $("#toast"),
  confettiLayer: $("#confettiLayer")
};

init();

function init() {
  state.name = getNameFromUrl();

  if (state.name) {
    els.pageTitle.textContent = `Eine kleine Frage für ${state.name}`;
    els.introHeadline.textContent = `Hey ${state.name}.`;
    els.footerName.textContent = `Für ${state.name}.`;
  }

  const intro = "Du hast dem IT-Guy eine Chance gegeben. Dieser Link ist der direkte Versuch, daraus einen guten Abend zu machen.";
  typeText(els.introText, intro, 18);

  applyStoredTheme();
  setupDates();
  bindEvents();
  updateProgress();
}

function getNameFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("name") || params.get("to") || "";
  return raw.trim().slice(0, 40);
}

function bindEvents() {
  els.themeToggle.addEventListener("click", toggleTheme);
  els.startBtn.addEventListener("click", () => goToStep(1));

  els.yesBtn.addEventListener("click", () => {
    softVibrate(25);
    goToStep(2);
    runCompatibilitySequence();
  });

  els.noBtn.addEventListener("pointerenter", evadeNoButton);
  els.noBtn.addEventListener("pointerdown", evadeNoButton);
  els.noBtn.addEventListener("focus", evadeNoButton);

  els.dateNextBtn.addEventListener("click", confirmDate);

  els.dateInput.addEventListener("change", () => {
    state.selectedDate = els.dateInput.value;
  });

  els.timeInput.addEventListener("change", () => {
    state.selectedTime = els.timeInput.value || "18:00";
  });

  els.foodGrid.addEventListener("click", (event) => {
    const card = event.target.closest(".food-card");
    if (!card) return;
    selectFood(card.dataset.food);
  });

  els.shareImageBtn.addEventListener("click", shareGeneratedImage);
  els.calendarBtn.addEventListener("click", downloadCalendarFile);
  els.copyBtn.addEventListener("click", copyFinalText);
  els.restartBtn.addEventListener("click", restartFlow);

  window.addEventListener("resize", () => {
    if (state.step === 1) resetNoButtonPosition();
  });
}

function goToStep(stepNumber) {
  state.step = stepNumber;

  $$(".step").forEach((step) => {
    step.classList.toggle("is-active", Number(step.dataset.step) === stepNumber);
    if (Number(step.dataset.step) === stepNumber) {
      step.scrollTop = 0;
    }
  });

  updateProgress();
}

function updateProgress() {
  const max = steps.length - 1;
  const percent = Math.round((state.step / max) * 100);

  els.progressLabel.textContent = steps[state.step] || "Fortschritt";
  els.progressPercent.textContent = `${percent}%`;
  els.progressBar.style.width = `${percent}%`;
}

function typeText(element, text, speed = 20) {
  if (state.typingTimer) clearInterval(state.typingTimer);

  element.textContent = "";
  let index = 0;

  state.typingTimer = setInterval(() => {
    element.textContent += text.charAt(index);
    index += 1;

    if (index >= text.length) {
      clearInterval(state.typingTimer);
      state.typingTimer = null;
    }
  }, speed);
}

function evadeNoButton(event) {
  if (event) event.preventDefault();

  state.noAttempts += 1;
  softVibrate(16);

  const noBtn = els.noBtn;
  const arena = els.buttonArena;
  const arenaRect = arena.getBoundingClientRect();
  const btnRect = noBtn.getBoundingClientRect();

  const padding = 14;
  const maxLeft = Math.max(padding, arenaRect.width - btnRect.width - padding);
  const maxTop = Math.max(padding, arenaRect.height - btnRect.height - padding);

  let newLeft = randomInt(padding, maxLeft);
  let newTop = randomInt(padding, maxTop);

  const yesRect = els.yesBtn.getBoundingClientRect();
  const arenaLeft = arenaRect.left;
  const arenaTop = arenaRect.top;

  const yesBox = {
    left: yesRect.left - arenaLeft - 16,
    right: yesRect.right - arenaLeft + 16,
    top: yesRect.top - arenaTop - 16,
    bottom: yesRect.bottom - arenaTop + 16
  };

  for (let i = 0; i < 12; i += 1) {
    const overlapsYes =
      newLeft < yesBox.right &&
      newLeft + btnRect.width > yesBox.left &&
      newTop < yesBox.bottom &&
      newTop + btnRect.height > yesBox.top;

    if (!overlapsYes) break;

    newLeft = randomInt(padding, maxLeft);
    newTop = randomInt(padding, maxTop);
  }

  noBtn.style.left = `${newLeft}px`;
  noBtn.style.top = `${newTop}px`;
  noBtn.style.transform = `rotate(${randomInt(-11, 11)}deg)`;

  noBtn.textContent = noTexts[state.noAttempts % noTexts.length];
  els.noHint.textContent = noHints[(state.noAttempts - 1) % noHints.length];

  if (state.noAttempts >= 5) {
    noBtn.classList.add("is-tired");
  }
}

function resetNoButtonPosition() {
  els.noBtn.style.left = "";
  els.noBtn.style.top = "";
  els.noBtn.style.transform = "";
}

function runCompatibilitySequence() {
  const checks = [els.checkOne, els.checkTwo, els.checkThree];

  checks.forEach((check) => {
    check.classList.remove("done");
    check.textContent = check.textContent.replace("✓", "○");
  });

  loadingLines.forEach((line, index) => {
    setTimeout(() => {
      els.loadingLine.textContent = line;
    }, index * 600);
  });

  checks.forEach((check, index) => {
    setTimeout(() => {
      check.classList.add("done");
      check.textContent = check.textContent.replace("○", "✓");
      softVibrate(12);
    }, 600 + index * 600);
  });

  setTimeout(() => {
    goToStep(3);
  }, 3100);
}

function setupDates() {
  const today = new Date();
  const todayIso = toISODate(today);

  els.dateInput.min = todayIso;
  els.dateInput.value = todayIso;
  state.selectedDate = todayIso;

  const options = getQuickDateOptions(today);

  els.quickDates.innerHTML = "";

  options.forEach((option) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quick-date";
    btn.textContent = option.label;
    btn.dataset.date = option.iso;
    btn.addEventListener("click", () => {
      els.dateInput.value = option.iso;
      state.selectedDate = option.iso;
      showToast(`${option.label} ausgewählt.`);
    });
    els.quickDates.appendChild(btn);
  });
}

function getQuickDateOptions(today) {
  const tomorrow = addDays(today, 1);
  const friday = nextWeekday(today, 5);
  const saturday = nextWeekday(today, 6);
  const nextWeek = addDays(today, 7);

  return [
    { label: "Morgen", iso: toISODate(tomorrow) },
    { label: "Freitag", iso: toISODate(friday) },
    { label: "Samstag", iso: toISODate(saturday) },
    { label: "Nächste Woche", iso: toISODate(nextWeek) }
  ];
}

function confirmDate() {
  const date = els.dateInput.value;
  const time = els.timeInput.value || "18:00";

  if (!date) {
    shake(els.dateInput);
    showToast("Bitte ein Datum auswählen.");
    return;
  }

  const selected = new Date(`${date}T${time}`);
  const now = new Date();

  if (selected < now) {
    shake(els.dateInput);
    shake(els.timeInput);
    showToast("Vergangenheit ist nicht auswählbar.");
    return;
  }

  state.selectedDate = date;
  state.selectedTime = time;

  softVibrate(20);
  goToStep(4);
}

function selectFood(food) {
  state.selectedFood = food;
  softVibrate(30);

  $$(".food-card").forEach((card) => {
    card.style.borderColor = card.dataset.food === food ? "rgba(40, 209, 124, .85)" : "";
  });

  buildFinalScreen();
  goToStep(5);
  fireConfetti();
}

function buildFinalScreen() {
  const dateLabel = formatDateLong(state.selectedDate);
  const timeLabel = `${state.selectedTime} Uhr`;
  const food = state.selectedFood;

  els.summaryDate.textContent = dateLabel;
  els.summaryTime.textContent = timeLabel;
  els.summaryFood.textContent = `${foodEmoji[food] || ""} ${food}`.trim();

  const namePart = state.name ? `${state.name}, ` : "";

  els.finalText.textContent =
    `${namePart}okay. Date am ${dateLabel}. Wir gehen ${food} essen um ${timeLabel}. Kein Zurück mehr.`;

  startCountdown();
}

function startCountdown() {
  if (state.countdownTimer) clearInterval(state.countdownTimer);

  const target = new Date(`${state.selectedDate}T${state.selectedTime}`);

  const render = () => {
    const now = new Date();
    const diff = target - now;

    if (diff <= 0) {
      els.countdownText.textContent = "Der Termin ist jetzt.";
      clearInterval(state.countdownTimer);
      return;
    }

    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);

    if (days > 0) {
      els.countdownText.textContent = `Noch ${days} Tag(e), ${hours} Stunde(n) und ${minutes} Minute(n).`;
    } else {
      els.countdownText.textContent = `Noch ${hours} Stunde(n) und ${minutes} Minute(n).`;
    }
  };

  render();
  state.countdownTimer = setInterval(render, 30000);
}

async function copyFinalText() {
  const text = els.finalText.textContent;

  try {
    await navigator.clipboard.writeText(text);
    showToast("Text kopiert.");
    softVibrate(20);
  } catch {
    showToast("Kopieren nicht erlaubt. Manuell markieren.");
  }
}

function downloadCalendarFile() {
  if (!state.selectedDate || !state.selectedTime || !state.selectedFood) {
    showToast("Erst Date vollständig planen.");
    return;
  }

  const title = "Date";
  const description = `Date: ${state.selectedFood} essen.`;
  const start = new Date(`${state.selectedDate}T${state.selectedTime}:00`);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//date-meme//github-pages//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${Date.now()}-${Math.random().toString(16).slice(2)}@date-meme`,
    `DTSTAMP:${formatICSDate(new Date())}`,
    `DTSTART:${formatICSDate(start)}`,
    `DTEND:${formatICSDate(end)}`,
    `SUMMARY:${escapeICSText(title)}`,
    `DESCRIPTION:${escapeICSText(description)}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  downloadBlob(blob, "date.ics");
  showToast("Kalenderdatei erstellt.");
}

async function shareGeneratedImage() {
  if (!state.selectedDate || !state.selectedTime || !state.selectedFood) {
    showToast("Erst Date vollständig planen.");
    return;
  }

  const blob = await generateShareImageBlob();
  const file = new File([blob], "date-plan.png", { type: "image/png" });

  if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
    try {
      await navigator.share({
        title: "Date steht",
        text: els.finalText.textContent,
        files: [file]
      });
      return;
    } catch {
      // User cancelled or share failed. Fall through to download.
    }
  }

  downloadBlob(blob, "date-plan.png");
  showToast("Bild heruntergeladen.");
}

async function generateShareImageBlob() {
  const canvas = document.createElement("canvas");
  const width = 1080;
  const height = 1350;
  const dpr = 1;

  canvas.width = width * dpr;
  canvas.height = height * dpr;

  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#151827");
  gradient.addColorStop(0.48, "#312e81");
  gradient.addColorStop(1, "#103322");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  drawCircle(ctx, 130, 150, 260, "rgba(255,159,122,.35)");
  drawCircle(ctx, 980, 1140, 340, "rgba(40,209,124,.24)");
  drawCircle(ctx, 860, 210, 190, "rgba(124,58,237,.32)");

  roundRect(ctx, 86, 92, 908, 1166, 58);
  ctx.fillStyle = "rgba(255,255,255,.13)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.24)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#28d17c";
  ctx.font = "900 34px Arial, sans-serif";
  ctx.fillText("DATE APPROVED", 142, 180);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 92px Arial, sans-serif";
  wrapText(ctx, "Deal.", 142, 300, 790, 96);

  ctx.fillStyle = "rgba(255,255,255,.78)";
  ctx.font = "500 42px Arial, sans-serif";
  const namePart = state.name ? `${state.name}, ` : "";
  wrapText(
    ctx,
    `${namePart}Date am ${formatDateLong(state.selectedDate)} um ${state.selectedTime} Uhr.`,
    142,
    405,
    790,
    56
  );

  drawInfoBox(ctx, 142, 615, "DATUM", formatDateLong(state.selectedDate));
  drawInfoBox(ctx, 142, 765, "UHRZEIT", `${state.selectedTime} Uhr`);
  drawInfoBox(ctx, 142, 915, "ESSEN", `${foodEmoji[state.selectedFood] || ""} ${state.selectedFood}`.trim());

  ctx.fillStyle = "rgba(255,255,255,.64)";
  ctx.font = "500 32px Arial, sans-serif";
  wrapText(ctx, "Kein Zurück mehr. Kalender ist quasi informiert.", 142, 1125, 790, 46);

  ctx.fillStyle = "rgba(255,255,255,.34)";
  ctx.font = "600 26px Arial, sans-serif";
  ctx.fillText("erstellt mit HTML, CSS und JS", 142, 1202);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 0.95);
  });
}

function drawInfoBox(ctx, x, y, label, value) {
  roundRect(ctx, x, y, 796, 112, 26);
  ctx.fillStyle = "rgba(255,255,255,.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.18)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#ff9f7a";
  ctx.font = "900 24px Arial, sans-serif";
  ctx.fillText(label, x + 32, y + 40);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 36px Arial, sans-serif";
  wrapText(ctx, value, x + 32, y + 82, 720, 40);
}

function drawCircle(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 10, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(" ");
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = test;
    }
  }

  if (line) ctx.fillText(line, x, y);
}

function restartFlow() {
  state.selectedFood = "";
  state.noAttempts = 0;

  els.noBtn.textContent = "Nein";
  els.noBtn.classList.remove("is-tired");
  els.noHint.textContent = noHints[0];
  resetNoButtonPosition();
  setupDates();

  goToStep(1);
}

function applyStoredTheme() {
  const stored = localStorage.getItem("date-page-theme");
  const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  const theme = stored || (prefersLight ? "light" : "dark");

  document.documentElement.dataset.theme = theme;
  els.themeIcon.textContent = theme === "light" ? "☀" : "☾";
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  const next = current === "light" ? "dark" : "light";

  document.documentElement.dataset.theme = next;
  localStorage.setItem("date-page-theme", next);
  els.themeIcon.textContent = next === "light" ? "☀" : "☾";
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    els.toast.classList.remove("is-visible");
  }, 2200);
}

function shake(element) {
  element.classList.remove("shake");
  void element.offsetWidth;
  element.classList.add("shake");
}

function fireConfetti() {
  els.confettiLayer.innerHTML = "";

  const colors = ["#28d17c", "#ff9f7a", "#ff4d68", "#7c3aed", "#f8fafc"];

  for (let i = 0; i < 72; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = `${randomInt(1600, 3200)}ms`;
    piece.style.animationDelay = `${randomInt(0, 280)}ms`;
    piece.style.setProperty("--drift", `${randomInt(-120, 120)}px`);
    els.confettiLayer.appendChild(piece);
  }

  setTimeout(() => {
    els.confettiLayer.innerHTML = "";
  }, 3800);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function escapeICSText(value) {
  return String(value)
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\n", "\\n");
}

function formatICSDate(date) {
  const pad = (value) => String(value).padStart(2, "0");

  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    "T",
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
    "Z"
  ].join("");
}

function softVibrate(duration) {
  if ("vibrate" in navigator) navigator.vibrate(duration);
}

function randomInt(min, max) {
  const low = Math.ceil(min);
  const high = Math.floor(max);
  return Math.floor(Math.random() * (high - low + 1)) + low;
}

function toISODate(date) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const year = copy.getFullYear();
  const month = String(copy.getMonth() + 1).padStart(2, "0");
  const day = String(copy.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function nextWeekday(date, weekday) {
  const copy = new Date(date);
  const current = copy.getDay();
  let diff = weekday - current;

  if (diff <= 0) diff += 7;

  copy.setDate(copy.getDate() + diff);
  return copy;
}

function formatDateLong(value) {
  const date = new Date(`${value}T12:00:00`);

  return date.toLocaleDateString("de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}
