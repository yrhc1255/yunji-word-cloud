const STORAGE_KEY = "yunji-word-cloud-v1";
const colors = ["#174d3b", "#ec6b3a", "#17201c", "#2d7660", "#9d4d2f"];
const form = document.querySelector("#word-form");
const input = document.querySelector("#word-input");
const cloud = document.querySelector("#cloud");
const totalEl = document.querySelector("#total-count");
const uniqueEl = document.querySelector("#unique-count");

let words = loadWords();

function loadWords() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}

function saveWords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
}

function splitWords(value) {
  return value.split(/[，,、\n]+/).map((word) => word.trim()).filter(Boolean).slice(0, 30);
}

function hash(text) {
  return [...text].reduce((value, char) => ((value << 5) - value + char.charCodeAt(0)) | 0, 0);
}

function positionFor(word, index, count) {
  const seed = Math.abs(hash(word));
  const angle = index * 2.399 + (seed % 31) / 10;
  const radius = Math.sqrt((index + 1) / (count + 1)) * 42;
  return {
    x: 50 + Math.cos(angle) * radius,
    y: 50 + Math.sin(angle) * radius * 0.72,
    rotate: seed % 7 === 0 ? -7 : seed % 5 === 0 ? 7 : 0,
  };
}

function render() {
  const entries = Object.entries(words).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hant"));
  const total = entries.reduce((sum, [, count]) => sum + count, 0);
  totalEl.textContent = total;
  uniqueEl.textContent = entries.length;
  cloud.replaceChildren();

  if (!entries.length) {
    cloud.innerHTML = '<div class="empty-state"><span>01</span><p>從上方輸入第一個詞語<br>開始聚集全班的想法</p></div>';
    return;
  }

  const max = Math.max(...entries.map(([, count]) => count));
  entries.slice(0, 80).forEach(([word, count], index, visible) => {
    const position = positionFor(word, index, visible.length);
    const button = document.createElement("button");
    button.className = "cloud-word";
    button.type = "button";
    button.textContent = word;
    button.title = `${word}：${count} 次（點選可減少一次）`;
    button.setAttribute("aria-label", button.title);
    button.style.left = `${position.x}%`;
    button.style.top = `${position.y}%`;
    button.style.fontSize = `${Math.round(18 + Math.sqrt(count / max) * 48)}px`;
    button.style.color = colors[Math.abs(hash(word)) % colors.length];
    button.style.setProperty("--rotate", `${position.rotate}deg`);
    button.addEventListener("click", () => removeWord(word));
    cloud.append(button);
  });
}

function removeWord(word) {
  words[word] -= 1;
  if (words[word] <= 0) delete words[word];
  saveWords();
  render();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const additions = splitWords(input.value);
  additions.forEach((word) => { words[word] = (words[word] || 0) + 1; });
  saveWords();
  input.value = "";
  input.focus();
  render();
});

document.querySelector("#clear-btn").addEventListener("click", () => {
  if (!Object.keys(words).length || confirm("確定要清除所有詞語嗎？")) {
    words = {};
    saveWords();
    render();
  }
});

document.querySelector("#download-btn").addEventListener("click", () => {
  const canvas = document.querySelector("#export-canvas");
  const ctx = canvas.getContext("2d");
  const scale = 2;
  canvas.width = 1200 * scale;
  canvas.height = 675 * scale;
  ctx.scale(scale, scale);
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0, 0, 1200, 675);
  ctx.fillStyle = "#174d3b";
  ctx.font = '900 28px "Noto Sans TC", sans-serif';
  ctx.fillText("雲集｜班級文字雲", 52, 65);

  const entries = Object.entries(words).sort((a, b) => b[1] - a[1]).slice(0, 60);
  const max = Math.max(1, ...entries.map(([, count]) => count));
  entries.forEach(([word, count], index) => {
    const pos = positionFor(word, index, entries.length);
    const size = Math.round(20 + Math.sqrt(count / max) * 54);
    ctx.font = `900 ${size}px "Noto Sans TC", sans-serif`;
    ctx.fillStyle = colors[Math.abs(hash(word)) % colors.length];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(word, 110 + pos.x * 9.8, 60 + pos.y * 5.5);
  });

  const link = document.createElement("a");
  link.download = `班級文字雲-${new Date().toISOString().slice(0, 10)}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
});

render();
