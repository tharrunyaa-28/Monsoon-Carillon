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
const LEVEL_SCENES = {
  "THE WOODLAND EDGE": { seed: 3, mistOffset: 0 },
  "THE STONE BRIDGE": { seed: 17, mistOffset: 28 },
  "THE LANTERN GROVE": { seed: 31, mistOffset: -22 },
  "THE PADDY TERRACES": { seed: 47, mistOffset: 14 },
  "THE WATERFALL PASS": { seed: 61, mistOffset: -34 },
};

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
let sceneTime = 0;

const rainDrops = Array.from({ length: 92 }, (_, index) => ({
  x: (index * 137.5) % VIEW_WIDTH,
  y: (index * 83.7) % VIEW_HEIGHT,
  length: 8 + ((index * 19) % 12),
  speed: 150 + ((index * 23) % 110),
  opacity: 0.12 + ((index * 7) % 18) / 100,
}));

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

function drawCloud(x, y, scale, opacity) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.globalAlpha = opacity;
  context.fillStyle = "#e3e1cf";
  context.beginPath();
  context.ellipse(0, 7, 42, 12, 0, 0, Math.PI * 2);
  context.ellipse(-22, 2, 20, 13, 0, 0, Math.PI * 2);
  context.ellipse(1, -3, 25, 19, 0, 0, Math.PI * 2);
  context.ellipse(25, 4, 22, 14, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawMountain(points, color) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index][0], points[index][1]);
  }
  context.lineTo(VIEW_WIDTH, 360);
  context.lineTo(0, 360);
  context.closePath();
  context.fillStyle = color;
  context.fill();
}

function drawTree(x, baseY, scale, color, trunkColor) {
  context.save();
  context.translate(x, baseY);
  context.scale(scale, scale);
  context.fillStyle = trunkColor;
  context.fillRect(-5, -55, 10, 58);
  context.fillStyle = color;
  context.beginPath();
  context.ellipse(0, -68, 28, 35, 0, 0, Math.PI * 2);
  context.ellipse(-17, -48, 20, 26, -0.5, 0, Math.PI * 2);
  context.ellipse(17, -48, 20, 27, 0.5, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawTerrace(y, height, index) {
  const greens = ["#375b3d", "#426b43", "#33573b", "#4b7145", "#365b3d"];
  const topCurve = y + ((index % 2) * 8);
  const bottomCurve = topCurve + height;

  context.beginPath();
  context.moveTo(0, topCurve + 11);
  context.quadraticCurveTo(250, topCurve - 16, 500, topCurve + 7);
  context.quadraticCurveTo(750, topCurve + 25, VIEW_WIDTH, topCurve - 4);
  context.lineTo(VIEW_WIDTH, bottomCurve - 7);
  context.quadraticCurveTo(730, bottomCurve + 18, 480, bottomCurve - 3);
  context.quadraticCurveTo(220, bottomCurve - 20, 0, bottomCurve + 7);
  context.closePath();
  context.fillStyle = greens[index % greens.length];
  context.fill();

  context.beginPath();
  context.moveTo(0, topCurve + 11);
  context.quadraticCurveTo(250, topCurve - 16, 500, topCurve + 7);
  context.quadraticCurveTo(750, topCurve + 25, VIEW_WIDTH, topCurve - 4);
  context.strokeStyle = "rgba(190, 166, 112, 0.8)";
  context.lineWidth = 5;
  context.stroke();

  context.beginPath();
  context.moveTo(40, topCurve + 20);
  context.quadraticCurveTo(280, topCurve - 1, 520, topCurve + 19);
  context.quadraticCurveTo(750, topCurve + 34, 930, topCurve + 9);
  context.strokeStyle = "rgba(177, 198, 155, 0.34)";
  context.lineWidth = 2;
  context.stroke();
}

function drawWaterfall() {
  const water = context.createLinearGradient(748, 143, 768, 362);
  water.addColorStop(0, "rgba(221, 226, 205, 0.8)");
  water.addColorStop(0.55, "rgba(174, 202, 187, 0.72)");
  water.addColorStop(1, "rgba(118, 160, 143, 0.18)");

  context.beginPath();
  context.moveTo(744, 151);
  context.bezierCurveTo(755, 214, 741, 253, 758, 303);
  context.bezierCurveTo(766, 326, 751, 343, 766, 370);
  context.lineTo(789, 370);
  context.bezierCurveTo(776, 334, 793, 314, 780, 286);
  context.bezierCurveTo(771, 245, 787, 207, 773, 151);
  context.closePath();
  context.fillStyle = water;
  context.fill();

  context.strokeStyle = "rgba(245, 240, 218, 0.65)";
  context.lineWidth = 2;
  for (let index = 0; index < 3; index += 1) {
    const x = 751 + index * 9;
    context.beginPath();
    context.moveTo(x, 170 + index * 13);
    context.bezierCurveTo(x + 8, 226, x - 5, 266, x + 7, 310);
    context.stroke();
  }

  context.beginPath();
  context.ellipse(773, 369, 38, 9, 0, 0, Math.PI * 2);
  context.fillStyle = "rgba(154, 190, 169, 0.52)";
  context.fill();
}

function drawStoneChannels() {
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(770, 360);
  context.bezierCurveTo(705, 386, 813, 398, 748, 425);
  context.bezierCurveTo(680, 452, 805, 467, 737, 495);
  context.strokeStyle = "#897f62";
  context.lineWidth = 12;
  context.stroke();

  context.beginPath();
  context.moveTo(770, 360);
  context.bezierCurveTo(705, 386, 813, 398, 748, 425);
  context.bezierCurveTo(680, 452, 805, 467, 737, 495);
  context.strokeStyle = "rgba(155, 190, 171, 0.82)";
  context.lineWidth = 6;
  context.stroke();

  context.fillStyle = "#a99a73";
  for (let index = 0; index < 9; index += 1) {
    const x = 710 + ((index * 79) % 240);
    const y = 389 + index * 15;
    context.beginPath();
    context.ellipse(x, y, 7 + (index % 3), 3, -0.15, 0, Math.PI * 2);
    context.fill();
  }
}

function drawRain(time) {
  context.lineWidth = 1;
  for (const drop of rainDrops) {
    const y = (drop.y + time * drop.speed) % (VIEW_HEIGHT + drop.length);
    context.strokeStyle = `rgba(222, 231, 218, ${drop.opacity})`;
    context.beginPath();
    context.moveTo(drop.x, y);
    context.lineTo(drop.x - 4, y + drop.length);
    context.stroke();
  }
}

function drawEnvironment(time) {
  const scene = LEVEL_SCENES[selectedLevel] || LEVEL_SCENES["THE WOODLAND EDGE"];
  const still = document.documentElement.classList.contains("reduce-motion");
  const animationTime = still ? 0 : time;
  const gradient = context.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, "#7c897d");
  gradient.addColorStop(0.47, "#596d59");
  gradient.addColorStop(1, "#243c2c");
  context.fillStyle = gradient;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  const glow = context.createRadialGradient(470, 188, 10, 470, 188, 440);
  glow.addColorStop(0, "rgba(211, 190, 132, 0.3)");
  glow.addColorStop(1, "rgba(211, 190, 132, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  drawCloud(((110 + animationTime * 5 + scene.mistOffset) % 1160) - 100, 91, 1.05, 0.48);
  drawCloud(((568 + animationTime * 3) % 1180) - 110, 137, 0.72, 0.36);

  drawMountain(
    [[0, 280], [112, 198], [190, 236], [335, 118], [461, 225], [592, 158], [735, 241], [864, 177], [960, 233]],
    "#738071",
  );
  drawMountain(
    [[0, 309], [108, 244], [214, 275], [352, 185], [474, 269], [608, 207], [731, 269], [835, 218], [960, 280]],
    "#526b54",
  );

  context.fillStyle = "rgba(225, 224, 202, 0.28)";
  context.beginPath();
  context.moveTo(335, 118);
  context.lineTo(305, 143);
  context.lineTo(333, 138);
  context.lineTo(349, 156);
  context.lineTo(366, 143);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(864, 177);
  context.lineTo(843, 198);
  context.lineTo(864, 190);
  context.lineTo(883, 205);
  context.closePath();
  context.fill();

  drawWaterfall();

  context.fillStyle = "#294732";
  context.beginPath();
  context.moveTo(0, 300);
  context.quadraticCurveTo(180, 268, 348, 301);
  context.quadraticCurveTo(530, 333, 704, 294);
  context.quadraticCurveTo(837, 272, VIEW_WIDTH, 306);
  context.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  context.lineTo(0, VIEW_HEIGHT);
  context.closePath();
  context.fill();

  for (let index = 0; index < 5; index += 1) {
    drawTerrace(308 + index * 47, 42, index + scene.seed);
  }

  drawStoneChannels();
  drawTree(62, 354, 1.3, "#294632", "#473e2e");
  drawTree(137, 328, 0.82, "#38593a", "#514831");
  drawTree(898, 353, 1.36, "#253e2e", "#473e2e");
  drawTree(828, 330, 0.8, "#3c5a3b", "#514831");

  context.fillStyle = "rgba(18, 38, 26, 0.38)";
  context.fillRect(0, 500, VIEW_WIDTH, 40);
  drawRain(animationTime);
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
  drawEnvironment(sceneTime);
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
  sceneTime += deltaTime;

  if (isPlaying) {
    updatePlayer(deltaTime);
    render();
  }
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
