const state = {
  images: [],
  currentPuzzle: null,
  order: [],
  selectedIndex: null,
  moves: 0,
  isRevealing: false,
};

const els = {
  gateScreen: document.querySelector("#gateScreen"),
  mainScreen: document.querySelector("#mainScreen"),
  topbar: document.querySelector(".topbar"),
  passwordForm: document.querySelector("#passwordForm"),
  passwordInput: document.querySelector("#passwordInput"),
  formMessage: document.querySelector("#formMessage"),
  puzzleMenu: document.querySelector("#puzzleMenu"),
  menuTemplate: document.querySelector("#menuCardTemplate"),
  puzzleStage: document.querySelector("#puzzleStage"),
  revealScreen: document.querySelector("#revealScreen"),
  finalScreen: document.querySelector("#finalScreen"),
  stageEyebrow: document.querySelector("#stageEyebrow"),
  stageTitle: document.querySelector("#stageTitle"),
  board: document.querySelector("#board"),
  movesCount: document.querySelector("#movesCount"),
  checkMessage: document.querySelector("#checkMessage"),
  checkButton: document.querySelector("#checkButton"),
  backButton: document.querySelector("#backButton"),
  shuffleButton: document.querySelector("#shuffleButton"),
  resetButton: document.querySelector("#resetButton"),
  revealPhoto: document.querySelector("#revealPhoto"),
  revealKicker: document.querySelector("#revealKicker"),
  revealTitle: document.querySelector("#revealTitle"),
  revealMessage: document.querySelector("#revealMessage"),
  nextButton: document.querySelector("#nextButton"),
};

const completedKey = "iubire-puzzle-completate";
const gridSize = 3;

function getCompleted() {
  try {
    return JSON.parse(localStorage.getItem(completedKey)) || [];
  } catch {
    return [];
  }
}

function setCompleted(list) {
  localStorage.setItem(completedKey, JSON.stringify([...new Set(list)]));
}

function showOnly(view) {
  [els.puzzleMenu, els.puzzleStage, els.revealScreen, els.finalScreen].forEach((el) => {
    el.classList.add("is-hidden");
  });
  els.topbar.classList.toggle("is-hidden", view !== els.puzzleMenu);
  view.classList.remove("is-hidden");
}

function b64ToBytes(value) {
  const raw = atob(value);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

async function deriveKey(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations: window.PUZZLE_DATA.kdf.iterations,
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
}

async function decryptImage(password, item) {
  const salt = b64ToBytes(item.salt);
  const iv = b64ToBytes(item.iv);
  const key = await deriveKey(password, salt);
  const bytes = b64ToBytes(item.ciphertext);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, bytes);
  return new TextDecoder().decode(plain);
}

async function unlock(password) {
  const images = [];
  for (const puzzle of window.PUZZLE_DATA.puzzles) {
    images.push(await decryptImage(password, puzzle));
  }
  state.images = images;
}

function renderMenu() {
  els.puzzleMenu.innerHTML = "";
  const completed = getCompleted();

  window.PUZZLE_DATA.puzzles.forEach((puzzle, index) => {
    const node = els.menuTemplate.content.firstElementChild.cloneNode(true);
    node.querySelector(".card-number").textContent = index + 1;
    node.querySelector(".card-title").textContent = puzzle.title;
    node.querySelector(".card-note").textContent = puzzle.note;
    node.querySelector(".card-status").textContent = completed.includes(puzzle.id)
      ? "deblocat deja"
      : "poza e ascunsă";
    node.addEventListener("click", () => startPuzzle(index));
    els.puzzleMenu.appendChild(node);
  });

  if (completed.length === window.PUZZLE_DATA.puzzles.length) {
    const finalButton = document.createElement("button");
    finalButton.className = "puzzle-card";
    finalButton.type = "button";
    finalButton.innerHTML = `
      <span class="card-number">∞</span>
      <span class="card-title">Finalul nostru</span>
      <span class="card-note">O scrisoare mică pentru inima ta mare.</span>
      <span class="card-status">deschide-o</span>
    `;
    finalButton.addEventListener("click", () => showOnly(els.finalScreen));
    els.puzzleMenu.appendChild(finalButton);
  }
}

function shuffledOrder(size) {
  const total = size * size;
  const ordered = Array.from({ length: total }, (_, index) => index);
  let shuffled = [...ordered];

  do {
    shuffled = [...ordered];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
  } while (isOrdered(shuffled));

  return shuffled;
}

function startPuzzle(index) {
  state.currentPuzzle = index;
  state.order = shuffledOrder(gridSize);
  state.selectedIndex = null;
  state.moves = 0;
  state.isRevealing = false;

  const puzzle = window.PUZZLE_DATA.puzzles[index];
  els.stageEyebrow.textContent = `puzzle ${index + 1} din 6`;
  els.stageTitle.textContent = puzzle.title;
  els.movesCount.textContent = "0";
  els.checkMessage.textContent = "Alege doua piese ca sa le schimbi intre ele.";
  els.board.style.aspectRatio = `${puzzle.width} / ${puzzle.height}`;

  renderBoard();
  showOnly(els.puzzleStage);
}

function renderBoard() {
  const image = state.images[state.currentPuzzle];
  const total = gridSize * gridSize;
  els.board.innerHTML = "";
  els.board.style.gridTemplateColumns = `repeat(${gridSize}, minmax(0, 1fr))`;

  for (let slot = 0; slot < total; slot += 1) {
    const piece = state.order[slot];
    const x = piece % gridSize;
    const y = Math.floor(piece / gridSize);
    const tile = document.createElement("button");

    tile.className = "tile";
    tile.type = "button";
    tile.dataset.mark = piece + 1;
    tile.style.backgroundImage = `url("${image}")`;
    tile.style.setProperty("--bg-size", `${gridSize * 100}% ${gridSize * 100}%`);
    tile.style.setProperty("--bg-pos", `${(x / (gridSize - 1)) * 100}% ${(y / (gridSize - 1)) * 100}%`);
    tile.setAttribute("aria-label", `Piesa ${slot + 1}`);
    tile.addEventListener("click", () => chooseTile(slot));

    if (state.selectedIndex === slot) {
      tile.classList.add("is-selected");
    }

    els.board.appendChild(tile);
  }
}

function chooseTile(slot) {
  if (state.isRevealing) return;

  if (state.selectedIndex === null) {
    state.selectedIndex = slot;
    els.checkMessage.textContent = `Ai ales piesa ${state.order[slot] + 1}. Alege locul cu care o schimbi.`;
    renderBoard();
    return;
  }

  if (state.selectedIndex === slot) {
    state.selectedIndex = null;
    els.checkMessage.textContent = "Alegerea a fost anulata.";
    renderBoard();
    return;
  }

  const old = state.order[state.selectedIndex];
  state.order[state.selectedIndex] = state.order[slot];
  state.order[slot] = old;
  state.selectedIndex = null;
  state.moves += 1;
  els.movesCount.textContent = state.moves;
  els.checkMessage.textContent = "Schimbare facuta.";

  renderBoard();
  checkSolved({ showHint: false });
}

function isOrdered(order) {
  return order.every((value, index) => value === index);
}

function isSolved() {
  return isOrdered(state.order);
}

function checkSolved({ showHint = true } = {}) {
  if (state.isRevealing) return true;

  if (isSolved()) {
    state.isRevealing = true;
    els.checkMessage.textContent = "Perfect. Poza se deschide acum.";
    setTimeout(revealPuzzle, 380);
    return true;
  }

  if (showHint) {
    const wrongCount = state.order.filter((value, index) => value !== index).length;
    els.checkMessage.textContent =
      wrongCount === 1
        ? "Mai e o piesa care nu e la locul ei."
        : `Mai sunt ${wrongCount} piese de aranjat. Numerele trebuie sa fie 1-9 in ordine.`;
  }

  return false;
}

function revealPuzzle() {
  [...els.board.children].forEach((tile) => tile.classList.add("is-solved"));

  const puzzle = window.PUZZLE_DATA.puzzles[state.currentPuzzle];
  const completed = getCompleted();
  setCompleted([...completed, puzzle.id]);

  els.revealPhoto.src = state.images[state.currentPuzzle];
  els.revealKicker.textContent = "ai deblocat o amintire";
  els.revealTitle.textContent = puzzle.revealTitle;
  els.revealMessage.textContent = puzzle.message;
  els.nextButton.textContent =
    getCompleted().length === window.PUZZLE_DATA.puzzles.length ? "Vezi finalul" : "Alege următorul puzzle";

  setTimeout(() => {
    showOnly(els.revealScreen);
  }, 260);
}

function showMenu() {
  renderMenu();
  showOnly(els.puzzleMenu);
}

els.passwordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = els.passwordInput.value.trim();
  els.formMessage.textContent = "Se deschide cutiuța cu amintiri...";

  try {
    await unlock(password);
    els.gateScreen.classList.add("is-hidden");
    els.mainScreen.classList.remove("is-hidden");
    els.passwordInput.value = "";
    showMenu();
  } catch {
    els.formMessage.textContent = "Parola nu e bună. Mai încearcă o dată, iubire.";
  }
});

els.backButton.addEventListener("click", showMenu);
els.checkButton.addEventListener("click", () => checkSolved({ showHint: true }));
els.shuffleButton.addEventListener("click", () => startPuzzle(state.currentPuzzle));
els.nextButton.addEventListener("click", () => {
  if (getCompleted().length === window.PUZZLE_DATA.puzzles.length) {
    showOnly(els.finalScreen);
  } else {
    showMenu();
  }
});
els.resetButton.addEventListener("click", () => {
  localStorage.removeItem(completedKey);
  showMenu();
});


