"use strict";

const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");
const menuScreen = document.getElementById("menu-screen");
const gameScreen = document.getElementById("game-screen");
const audioNotice = document.getElementById("audio-notice");
const soundButtons = [
  document.getElementById("sound-toggle"),
  document.getElementById("game-sound-toggle"),
];
const soundState = document.getElementById("sound-state");
const gameSoundState = document.querySelector(".game-sound-state");
const soundSwitch = document.querySelector(".sound-switch");
const motionSwitch = document.querySelector(".motion-switch");

const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 540;

canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const keys = new Set();
const pointer = {
  active: false,
  x: VIEW_WIDTH / 2,
  y: VIEW_HEIGHT / 2,
};

const player = {
  x: VIEW_WIDTH / 2,
  y: VIEW_HEIGHT / 2,
  radius: 17,
  speed: 260,
  color: "#d1b677",
};

let isPlaying = false;
let selectedLevel = "THE WOODLAND EDGE";
let soundEnabled = false;
let audioContext;
let rainGain;

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function pointerPosition(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - bounds.left) / bounds.width) * VIEW_WIDTH,
    y: ((event.clientY - bounds.top) / bounds.height) * VIEW_HEIGHT,
  };
}

function updatePlayer(deltaTime) {
  let horizontal = 0;
  let vertical = 0;

  if (keys.has("ArrowLeft") || keys.has("KeyA")) horizontal -= 1;
  if (keys.has("ArrowRight") || keys.has("KeyD")) horizontal += 1;
  if (keys.has("ArrowUp") || keys.has("KeyW")) vertical -= 1;
  if (keys.has("ArrowDown") || keys.has("KeyS")) vertical += 1;

  if (horizontal !== 0 || vertical !== 0) {
    pointer.active = false;
    const length = Math.hypot(horizontal, vertical);
    player.x += (horizontal / length) * player.speed * deltaTime;
    player.y += (vertical / length) * player.speed * deltaTime;
  } else if (pointer.active) {
    const dx = pointer.x - player.x;
    const dy = pointer.y - player.y;
    const distance = Math.hypot(dx, dy);

    if (distance > player.radius * 0.25) {
      const step = Math.min(player.speed * deltaTime, distance);
      player.x += (dx / distance) * step;
      player.y += (dy / distance) * step;
    }
  }

  player.x = clamp(player.x, player.radius, VIEW_WIDTH - player.radius);
  player.y = clamp(player.y, player.radius, VIEW_HEIGHT - player.radius);
}

function drawBackground() {
  const gradient = context.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, "#526b57");
  gradient.addColorStop(0.52, "#304a38");
  gradient.addColorStop(1, "#1a3025");
  context.fillStyle = gradient;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  const clearing = context.createRadialGradient(490, 255, 25, 490, 255, 400);
  clearing.addColorStop(0, "rgba(183, 177, 130, 0.20)");
  clearing.addColorStop(1, "rgba(183, 177, 130, 0)");
  context.fillStyle = clearing;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  context.strokeStyle = "rgba(224, 222, 190, 0.07)";
  context.lineWidth = 1;
  for (let x = 0; x <= VIEW_WIDTH; x += 48) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, VIEW_HEIGHT);
    context.stroke();
  }
  for (let y = 0; y <= VIEW_HEIGHT; y += 48) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(VIEW_WIDTH, y);
    context.stroke();
  }
}

function drawPlayer() {
  context.beginPath();
  context.arc(player.x, player.y, player.radius + 9, 0, Math.PI * 2);
  context.fillStyle = "rgba(209, 182, 119, 0.13)";
  context.fill();

  context.beginPath();
  context.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  context.fillStyle = player.color;
  context.fill();

  context.beginPath();
  context.arc(
    player.x - player.radius * 0.3,
    player.y - player.radius * 0.3,
    player.radius * 0.25,
    0,
    Math.PI * 2,
  );
  context.fillStyle = "rgba(255, 249, 226, 0.75)";
  context.fill();
}

function render() {
  drawBackground();
  drawPlayer();
}

function showPanel(panelId, trigger) {
  const panel = document.getElementById(panelId);
  panel.hidden = false;
  panel.returnFocus = trigger;
  panel.querySelector(".dialog-close").focus();
}

function closePanel(panel) {
  panel.hidden = true;
  const trigger = panel.returnFocus;
  if (trigger) trigger.focus();
}

function startGame() {
  document.getElementById("game-level").textContent = selectedLevel;
  menuScreen.hidden = true;
  gameScreen.hidden = false;
  isPlaying = true;
  canvas.focus({ preventScroll: true });
}

function updateSoundControls() {
  const stateLabel = soundEnabled ? "on" : "off";
  soundState.textContent = stateLabel;
  gameSoundState.textContent = stateLabel;
  soundSwitch.setAttribute("aria-checked", String(soundEnabled));
  soundButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(soundEnabled));
  });
}

function createRainSound() {
  audioContext = new window.AudioContext();
  const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let index = 0; index < channel.length; index += 1) {
    channel[index] = (Math.random() * 2 - 1) * 0.45;
  }

  const source = audioContext.createBufferSource();
  const highPass = audioContext.createBiquadFilter();
  const lowPass = audioContext.createBiquadFilter();
  rainGain = audioContext.createGain();
  source.buffer = buffer;
  source.loop = true;
  highPass.type = "highpass";
  highPass.frequency.value = 650;
  lowPass.type = "lowpass";
  lowPass.frequency.value = 5800;
  rainGain.gain.value = 0.0001;
  source.connect(highPass);
  highPass.connect(lowPass);
  lowPass.connect(rainGain);
  rainGain.connect(audioContext.destination);
  source.start();
}

async function setSoundEnabled(enabled) {
  audioNotice.textContent = "";
  if (!enabled) {
    soundEnabled = false;
    if (rainGain && audioContext) {
      rainGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.12);
    }
    updateSoundControls();
    return;
  }

  if (!window.AudioContext) {
    audioNotice.textContent = "Rain sounds are not supported in this browser.";
    return;
  }

  try {
    if (!audioContext) createRainSound();
    if (audioContext.state === "suspended") await audioContext.resume();
    rainGain.gain.setTargetAtTime(0.035, audioContext.currentTime, 0.2);
    soundEnabled = true;
    updateSoundControls();
  } catch (error) {
    soundEnabled = false;
    updateSoundControls();
    audioNotice.textContent = "Rain sounds could not be started. Please check your browser audio settings.";
    console.error("Unable to start rain ambience.", error);
  }
}

soundButtons.forEach((button) => {
  button.addEventListener("click", () => setSoundEnabled(!soundEnabled));
});

soundSwitch.addEventListener("click", () => setSoundEnabled(!soundEnabled));

document.getElementById("play-button").addEventListener("click", startGame);
document.getElementById("back-button").addEventListener("click", () => {
  isPlaying = false;
  pointer.active = false;
  keys.clear();
  gameScreen.hidden = true;
  menuScreen.hidden = false;
  document.getElementById("play-button").focus();
});

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => showPanel(button.dataset.panel, button));
});

document.querySelectorAll(".panel-backdrop").forEach((panel) => {
  panel.addEventListener("click", (event) => {
    if (event.target === panel || event.target.closest(".dialog-close")) {
      closePanel(panel);
    }
  });
});

document.querySelectorAll(".level-card").forEach((button) => {
  button.addEventListener("click", () => {
    selectedLevel = button.dataset.level;
    document.querySelectorAll(".level-card").forEach((card) => {
      card.classList.toggle("is-selected", card === button);
    });
    closePanel(document.getElementById("levels-panel"));
  });
});

motionSwitch.addEventListener("click", () => {
  const reduceMotion = motionSwitch.getAttribute("aria-checked") !== "true";
  motionSwitch.setAttribute("aria-checked", String(reduceMotion));
  document.documentElement.classList.toggle("reduce-motion", reduceMotion);
});

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
motionSwitch.setAttribute("aria-checked", String(prefersReducedMotion));
document.documentElement.classList.toggle("reduce-motion", prefersReducedMotion);
updateSoundControls();

window.addEventListener("keydown", (event) => {
  if (event.code === "Escape") {
    const openPanel = document.querySelector(".panel-backdrop:not([hidden])");
    if (openPanel) closePanel(openPanel);
  }
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code) &&
    isPlaying
  ) {
    event.preventDefault();
  }
  if (isPlaying) keys.add(event.code);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

function activatePointer(event) {
  const position = pointerPosition(event);
  pointer.x = position.x;
  pointer.y = position.y;
  pointer.active = true;
}

canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  activatePointer(event);
});

canvas.addEventListener("pointermove", (event) => {
  if (pointer.active) activatePointer(event);
});

canvas.addEventListener("pointerup", (event) => {
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
});

canvas.addEventListener("pointercancel", () => {
  pointer.active = false;
});

let previousTime = 0;

function gameLoop(currentTime) {
  const deltaTime = Math.min((currentTime - previousTime) / 1000, 0.1);
  previousTime = currentTime;

  if (isPlaying) {
    updatePlayer(deltaTime);
    render();
  }
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
