"use strict";

const canvas = document.getElementById("game-canvas");
const context = canvas.getContext("2d");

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
  radius: 20,
  speed: 260,
  color: "#38bdf8",
};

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
  context.fillStyle = "#111827";
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  context.strokeStyle = "rgba(148, 163, 184, 0.12)";
  context.lineWidth = 1;

  for (let x = 0; x <= VIEW_WIDTH; x += 40) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, VIEW_HEIGHT);
    context.stroke();
  }

  for (let y = 0; y <= VIEW_HEIGHT; y += 40) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(VIEW_WIDTH, y);
    context.stroke();
  }
}

function drawPlayer() {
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
  context.fillStyle = "rgba(255, 255, 255, 0.65)";
  context.fill();
}

function render() {
  drawBackground();
  drawPlayer();
}

let previousTime = 0;

function gameLoop(currentTime) {
  const deltaTime = Math.min((currentTime - previousTime) / 1000, 0.1);
  previousTime = currentTime;

  updatePlayer(deltaTime);
  render();
  requestAnimationFrame(gameLoop);
}

window.addEventListener("keydown", (event) => {
  if (
    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code)
  ) {
    event.preventDefault();
  }
  keys.add(event.code);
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

requestAnimationFrame(gameLoop);
