const moods = [
  { id: "happy", label: "Среќно", color: "#ffd84d" },
  { id: "relaxed", label: "Опуштено", color: "#6fcf97" },
  { id: "nostalgic", label: "Носталгично", color: "#b28b67" },
  { id: "stressed", label: "Под стрес", color: "#f26d6d" },
  { id: "sad", label: "Тажно", color: "#74a9ff" },
  { id: "focused", label: "Фокусирано", color: "#9b8cff" },
  { id: "anxious", label: "Вознемирено", color: "#f4a261" },
  { id: "depressed", label: "Потиштено", color: "#5b6472" },
  { id: "energetic", label: "Енергично", color: "#ff7ab6" },
  { id: "angry", label: "Луто", color: "#d62828" },
  { id: "okay", label: "Океј", color: "#9ca3af" },
  { id: "all-over-the-place", label: "Расеано", color: "#00b4d8" }
];

const positiveMoods = new Set(["happy", "relaxed", "energetic", "focused"]);
const heavyMoods = new Set(["stressed", "sad", "anxious", "depressed", "angry", "all-over-the-place"]);
const monthNames = [
  "јануари",
  "февруари",
  "март",
  "април",
  "мај",
  "јуни",
  "јули",
  "август",
  "септември",
  "октомври",
  "ноември",
  "декември"
];
const weekdayNames = [
  "недела",
  "понеделник",
  "вторник",
  "среда",
  "четврток",
  "петок",
  "сабота"
];

const storageKey = "colorrest-entries";
const calendarGrid = document.querySelector("#calendarGrid");
const monthLabel = document.querySelector("#monthLabel");
const selectedDateLabel = document.querySelector("#selectedDateLabel");
const moodOptions = document.querySelector("#moodOptions");
const entryForm = document.querySelector("#entryForm");
const bedTime = document.querySelector("#bedTime");
const wakeTime = document.querySelector("#wakeTime");
const dailyNote = document.querySelector("#dailyNote");
const sleepDuration = document.querySelector("#sleepDuration");
const averageSleep = document.querySelector("#averageSleep");
const commonMood = document.querySelector("#commonMood");
const wellbeingHint = document.querySelector("#wellbeingHint");

let visibleDate = new Date();
let selectedDate = new Date();
let entries = loadEntries();

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function friendlyDate(date) {
  return `${weekdayNames[date.getDay()]}, ${date.getDate()} ${monthNames[date.getMonth()]}`;
}

function loadEntries() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

function saveEntries() {
  localStorage.setItem(storageKey, JSON.stringify(entries));
}

function renderMoodOptions() {
  moodOptions.innerHTML = moods.map((mood) => `
    <label class="mood-choice">
      <input type="checkbox" name="mood" value="${mood.id}" />
      <span class="swatch" style="background:${mood.color}"></span>
      ${mood.label}
    </label>
  `).join("");
}

function getMoodColors(ids) {
  return ids
    .map((id) => moods.find((mood) => mood.id === id)?.color)
    .filter(Boolean);
}

function backgroundForMoods(ids) {
  const colors = getMoodColors(ids);
  if (colors.length === 0) return "";
  if (colors.length === 1) return colors[0];

  const stops = colors.map((color, index) => {
    const percent = Math.round((index / Math.max(colors.length - 1, 1)) * 100);
    return `${color} ${percent}%`;
  });

  return `linear-gradient(135deg, ${stops.join(", ")})`;
}

function calculateSleepMinutes(start, end) {
  if (!start || !end) return null;

  const [startHours, startMinutes] = start.split(":").map(Number);
  const [endHours, endMinutes] = end.split(":").map(Number);
  let startTotal = startHours * 60 + startMinutes;
  let endTotal = endHours * 60 + endMinutes;

  if (endTotal <= startTotal) endTotal += 24 * 60;
  return endTotal - startTotal;
}

function formatMinutes(totalMinutes) {
  if (totalMinutes === null || Number.isNaN(totalMinutes)) return "--";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes ? `${hours}ч ${minutes}мин` : `${hours}ч`;
}

function renderCalendar() {
  const year = visibleDate.getFullYear();
  const month = visibleDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const mondayOffset = (firstDay.getDay() + 6) % 7;

  monthLabel.textContent = `${monthNames[month]} ${year}`;

  const cells = [];
  for (let i = 0; i < mondayOffset; i += 1) {
    cells.push(`<div class="day-cell is-empty"></div>`);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const cellDate = new Date(year, month, day);
    const key = dateKey(cellDate);
    const entry = entries[key];
    const sleepMinutes = entry ? calculateSleepMinutes(entry.bedTime, entry.wakeTime) : null;
    const style = entry?.moods?.length ? `style="background:${backgroundForMoods(entry.moods)}"` : "";
    const selectedClass = key === dateKey(selectedDate) ? " is-selected" : "";

    cells.push(`
      <button class="day-cell${selectedClass}" type="button" data-date="${key}" ${style}>
        <span class="day-number">${day}</span>
        ${sleepMinutes ? `<span class="sleep-pill">${formatMinutes(sleepMinutes)}</span>` : ""}
      </button>
    `);
  }

  calendarGrid.innerHTML = cells.join("");
}

function fillFormForSelectedDay() {
  const key = dateKey(selectedDate);
  const entry = entries[key] || { moods: [], bedTime: "", wakeTime: "", note: "" };

  selectedDateLabel.textContent = friendlyDate(selectedDate);
  document.querySelectorAll('input[name="mood"]').forEach((checkbox) => {
    checkbox.checked = entry.moods.includes(checkbox.value);
  });
  bedTime.value = entry.bedTime;
  wakeTime.value = entry.wakeTime;
  dailyNote.value = entry.note;

  updateInsights();
}

function updateInsights() {
  const current = entries[dateKey(selectedDate)];
  const selectedSleep = current ? calculateSleepMinutes(current.bedTime, current.wakeTime) : null;
  sleepDuration.textContent = formatMinutes(selectedSleep);

  const monthEntries = Object.entries(entries)
    .filter(([key]) => key.startsWith(`${visibleDate.getFullYear()}-${String(visibleDate.getMonth() + 1).padStart(2, "0")}`))
    .map(([, entry]) => entry);

  const sleepValues = monthEntries
    .map((entry) => calculateSleepMinutes(entry.bedTime, entry.wakeTime))
    .filter((minutes) => minutes !== null);

  if (sleepValues.length) {
    const average = Math.round(sleepValues.reduce((sum, minutes) => sum + minutes, 0) / sleepValues.length);
    averageSleep.textContent = formatMinutes(average);
  } else {
    averageSleep.textContent = "--";
  }

  const moodCounts = new Map();
  monthEntries.flatMap((entry) => entry.moods || []).forEach((id) => {
    moodCounts.set(id, (moodCounts.get(id) || 0) + 1);
  });

  const topMood = [...moodCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  commonMood.textContent = topMood ? moods.find((mood) => mood.id === topMood[0]).label : "--";

  if (!current) {
    wellbeingHint.textContent = "Избери бои и време на спиење за да забележиш промени.";
    return;
  }

  const positiveCount = current.moods.filter((id) => positiveMoods.has(id)).length;
  const heavyCount = current.moods.filter((id) => heavyMoods.has(id)).length;

  if (positiveCount > heavyCount && positiveCount > 0) {
    wellbeingHint.textContent = "Денот имал повеќе светлина отколку тежина. Забележи што ти помогнало.";
  } else if (heavyCount > positiveCount && heavyCount > 0) {
    wellbeingHint.textContent = "Денес изгледа било потешко, но еден ден не е целата приказна. Утре може да биде подобро.";
  } else if (selectedSleep !== null && selectedSleep < 7 * 60) {
    wellbeingHint.textContent = "Краткото спиење може да ги засили чувствата. Помирно утре може да почне со одмор вечерва.";
  } else if (selectedSleep !== null && selectedSleep >= 8 * 60) {
    wellbeingHint.textContent = "Внесена е цела ноќ сон. Телото добило нешто корисно на кое може да се потпре.";
  } else if (current.moods.length > 1) {
    wellbeingHint.textContent = "Измешаните бои се нормални. Еден ден може да носи повеќе од едно чувство.";
  } else {
    wellbeingHint.textContent = "Продолжи да внесуваш една недела за да ја видиш твојата лична мапа на добросостојба.";
  }
}

function render() {
  renderCalendar();
  fillFormForSelectedDay();
}

renderMoodOptions();
render();

calendarGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-date]");
  if (!button) return;

  selectedDate = new Date(`${button.dataset.date}T12:00:00`);
  if (selectedDate.getMonth() !== visibleDate.getMonth()) {
    visibleDate = new Date(selectedDate);
  }
  render();
});

document.querySelector("#prevMonth").addEventListener("click", () => {
  visibleDate = new Date(visibleDate.getFullYear(), visibleDate.getMonth() - 1, 1);
  selectedDate = new Date(visibleDate.getFullYear(), visibleDate.getMonth(), 1);
  render();
});

document.querySelector("#nextMonth").addEventListener("click", () => {
  visibleDate = new Date(visibleDate.getFullYear(), visibleDate.getMonth() + 1, 1);
  selectedDate = new Date(visibleDate.getFullYear(), visibleDate.getMonth(), 1);
  render();
});

entryForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const selectedMoods = [...document.querySelectorAll('input[name="mood"]:checked')].map((input) => input.value);
  const key = dateKey(selectedDate);

  entries[key] = {
    moods: selectedMoods,
    bedTime: bedTime.value,
    wakeTime: wakeTime.value,
    note: dailyNote.value.trim()
  };

  saveEntries();
  render();
});

document.querySelector("#clearDay").addEventListener("click", () => {
  delete entries[dateKey(selectedDate)];
  saveEntries();
  render();
});
