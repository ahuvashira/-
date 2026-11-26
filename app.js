const STORAGE_KEY = "desi-sleep-entries-v1";
const reminderKey = "desi-sleep-reminder-date-v1";

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date, amount) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + amount);
  return copy;
}

function loadEntries() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}

let entries = loadEntries();

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function calculateStreak() {
  const today = new Date();
  let cursor = new Date(today);
  if (!entries[localDateKey(cursor)]) cursor = addDays(cursor, -1);
  let streak = 0;
  while (entries[localDateKey(cursor)]) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function render() {
  const todayKey = localDateKey();
  const isDone = Boolean(entries[todayKey]);
  const hearts = Object.keys(entries).filter(key => entries[key]).length;
  const streak = calculateStreak();

  document.getElementById("heartsCount").textContent = hearts;
  document.getElementById("streakCount").textContent = streak;

  const button = document.getElementById("sleepButton");
  const buttonText = document.getElementById("sleepButtonText");
  const buttonIcon = document.getElementById("sleepButtonIcon");
  const status = document.getElementById("statusText");
  button.classList.toggle("done", isDone);
  buttonIcon.textContent = isDone ? "♥" : "♡";
  buttonText.textContent = isDone ? "ישנתי בזמן היום!" : "ישנתי בזמן";
  status.textContent = isDone ? "כל הכבוד, דסי! הלב כבר אצלך 💗" : "עד השעה 23:30 — את יכולה לסמן שהלכת לישון";

  renderWeek();
}

function renderWeek() {
  const grid = document.getElementById("weekGrid");
  const today = new Date();
  const start = addDays(today, -6);
  grid.replaceChildren();

  const names = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
  for (let i = 0; i < 7; i++) {
    const date = addDays(start, i);
    const key = localDateKey(date);
    const done = Boolean(entries[key]);
    const day = document.createElement("div");
    day.className = `day${done ? " done" : ""}${key === localDateKey(today) ? " today" : ""}`;

    const name = document.createElement("span");
    name.className = "day-name";
    name.textContent = names[(date.getDay() + 6) % 7];

    const heart = document.createElement("span");
    heart.className = "day-heart";
    heart.textContent = done ? "♥" : "•";

    const number = document.createElement("strong");
    number.textContent = date.getDate();

    day.append(name, heart, number);
    grid.appendChild(day);
  }

  const startText = start.toLocaleDateString("he-IL", { day: "numeric", month: "numeric" });
  const endText = today.toLocaleDateString("he-IL", { day: "numeric", month: "numeric" });
  document.getElementById("weekRange").textContent = `${startText}–${endText}`;
}

const sleepButton = document.getElementById("sleepButton");
sleepButton.addEventListener("click", () => {
  const todayKey = localDateKey();
  if (entries[todayKey]) {
    delete entries[todayKey];
  } else {
    entries[todayKey] = true;
  }
  saveEntries();
  render();

  if (entries[todayKey]) {
    sleepButton.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 420 });
  }
});

const resetButton = document.getElementById("resetButton");
const resetDialog = document.getElementById("resetDialog");
resetButton.addEventListener("click", () => resetDialog.showModal());
document.getElementById("confirmReset").addEventListener("click", () => {
  entries = {};
  saveEntries();
  render();
});

let deferredInstallPrompt;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  document.getElementById("installButton").hidden = false;
});

document.getElementById("installButton").addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.getElementById("installButton").hidden = true;
});

window.addEventListener("appinstalled", () => {
  document.getElementById("installButton").hidden = true;
});

const reminderButton = document.getElementById("reminderButton");
reminderButton.addEventListener("click", async () => {
  if (!("Notification" in window)) {
    document.getElementById("tipText").textContent = "התזכורת זמינה בדפדפן כשאת במכשיר.";
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    document.getElementById("tipText").textContent = "התזכורת הופעלה 🌙";
    reminderButton.textContent = "התזכורת פעילה";
  } else {
    document.getElementById("tipText").textContent = "אפשר להפעיל תזכורת בהגדרות הדפדפן.";
  }
});

function checkReminder() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const now = new Date();
  const todayKey = localDateKey(now);
  if (now.getHours() === 23 && now.getMinutes() >= 0 && now.getMinutes() <= 5 && !entries[todayKey] && localStorage.getItem(reminderKey) !== todayKey) {
    new Notification("דסי ישנה בזמן", { body: "זה הזמן ללכת לישון ב־23:30 🌙", icon: "icon.svg" });
    localStorage.setItem(reminderKey, todayKey);
  }
}

setInterval(checkReminder, 30000);
checkReminder();
render();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
