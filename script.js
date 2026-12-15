const MIN_DICE = 1;
const MAX_DICE = 6;
const MAX_HISTORY = 15;

// 3x3 grid pip positions (0..8) for each die face (1..6)
const PIP_PATTERNS = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const diceContainer = document.getElementById("diceContainer");
const diceCountValue = document.getElementById("diceCountValue");
const decreaseBtn = document.getElementById("decreaseBtn");
const increaseBtn = document.getElementById("increaseBtn");
const rollBtn = document.getElementById("rollBtn");
const totalValue = document.getElementById("totalValue");
const historyList = document.getElementById("historyList");
const rollCountBadge = document.getElementById("rollCountBadge");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

let diceCount = 1;
let currentValues = [1];
let history = [];
let totalRolls = 0;
let isRolling = false;

function randomFace() {
  if (window.crypto && window.crypto.getRandomValues) {
    const array = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / 6) * 6;
    let value;
    do {
      window.crypto.getRandomValues(array);
      value = array[0];
    } while (value >= limit);
    return (value % 6) + 1;
  }
  return Math.floor(Math.random() * 6) + 1;
}

function createDieElement(value, index) {
  const die = document.createElement("div");
  die.className = "die";
  die.dataset.value = String(value);
  die.setAttribute("role", "img");
  die.setAttribute("aria-label", `${index + 1}번 주사위: ${value}`);
  die.title = "클릭해서 굴리기";

  const activePips = new Set(PIP_PATTERNS[value]);
  for (let i = 0; i < 9; i++) {
    const pip = document.createElement("span");
    pip.className = activePips.has(i) ? "pip visible" : "pip";
    die.appendChild(pip);
  }

  die.addEventListener("click", () => {
    if (!isRolling) {
      rollDice();
    }
  });

  return die;
}

function renderDice(values, animate = false) {
  diceContainer.innerHTML = "";
  values.forEach((value, idx) => {
    const die = createDieElement(value, idx);
    if (animate) {
      die.classList.add("rolling");
    }
    diceContainer.appendChild(die);
  });

  const sum = values.reduce((acc, v) => acc + v, 0);
  totalValue.textContent = String(sum);
}

function updateControls() {
  diceCountValue.textContent = String(diceCount);
  decreaseBtn.disabled = diceCount <= MIN_DICE || isRolling;
  increaseBtn.disabled = diceCount >= MAX_DICE || isRolling;
  rollBtn.disabled = isRolling;
}

function renderHistory() {
  rollCountBadge.textContent = `${totalRolls}회`;

  if (history.length === 0) {
    historyList.innerHTML = '<li class="history-empty">아직 주사위를 굴리지 않았습니다.</li>';
    return;
  }

  historyList.innerHTML = "";
  history.forEach((entry) => {
    const li = document.createElement("li");
    li.className = "history-item";

    const diceText = document.createElement("span");
    diceText.className = "history-dice";
    diceText.textContent = `[ ${entry.values.join(" · ")} ]`;

    const meta = document.createElement("span");
    meta.className = "history-meta";

    const sumSpan = document.createElement("span");
    sumSpan.className = "history-sum";
    sumSpan.textContent = `합계 ${entry.sum}`;

    const timeSpan = document.createElement("span");
    timeSpan.textContent = entry.time;

    meta.appendChild(sumSpan);
    meta.appendChild(timeSpan);

    li.appendChild(diceText);
    li.appendChild(meta);
    historyList.appendChild(li);
  });
}

function rollDice() {
  if (isRolling) return;
  isRolling = true;
  updateControls();

  const previewValues = Array.from({ length: diceCount }, () => randomFace());
  renderDice(previewValues, true);

  let ticks = 0;
  const maxTicks = 5;
  const interval = setInterval(() => {
    ticks += 1;
    const tempValues = Array.from({ length: diceCount }, () => randomFace());
    renderDice(tempValues, false);

    if (ticks >= maxTicks) {
      clearInterval(interval);
      currentValues = Array.from({ length: diceCount }, () => randomFace());
      renderDice(currentValues, false);

      const sum = currentValues.reduce((acc, v) => acc + v, 0);
      totalRolls += 1;
      const now = new Date().toLocaleTimeString("ko-KR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      history.unshift({ values: [...currentValues], sum, time: now });
      if (history.length > MAX_HISTORY) {
        history.pop();
      }
      renderHistory();

      isRolling = false;
      updateControls();
    }
  }, 75);
}

decreaseBtn.addEventListener("click", () => {
  if (diceCount > MIN_DICE) {
    diceCount -= 1;
    currentValues = currentValues.slice(0, diceCount);
    renderDice(currentValues, false);
    updateControls();
  }
});

increaseBtn.addEventListener("click", () => {
  if (diceCount < MAX_DICE) {
    diceCount += 1;
    currentValues.push(randomFace());
    renderDice(currentValues, false);
    updateControls();
  }
});

rollBtn.addEventListener("click", rollDice);

clearHistoryBtn.addEventListener("click", () => {
  history = [];
  totalRolls = 0;
  renderHistory();
});

document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !event.repeat) {
    const activeTag = document.activeElement?.tagName;
    if (activeTag !== "BUTTON" && activeTag !== "INPUT") {
      event.preventDefault();
      rollDice();
    }
  }
});

renderDice(currentValues, false);
updateControls();
renderHistory();
