"use strict";
/* input.js — keyboard and mouse, one small state object the rest of the
   game polls. Keys are tracked by code so WASD and arrows both drive;
   one-shot presses (item, gate choice, menus) queue up as events. */
window.HL = window.HL || {};

HL.newInput = function (canvas) {
  const input = {
    keys: {}, pressed: [], mouse: { x: 0, y: 0, clicked: false, down: false },
    steer: 0, throttle: 0, brake: false, drift: false
  };
  const down = e => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (!input.keys[e.code]) input.pressed.push(e.code);
    input.keys[e.code] = true;
  };
  const up = e => { input.keys[e.code] = false; };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  const toCanvas = e => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) / r.width * canvas.width;
    input.mouse.y = (e.clientY - r.top) / r.height * canvas.height;
  };
  canvas.addEventListener("mousemove", toCanvas);
  canvas.addEventListener("mousedown", e => {
    toCanvas(e); input.mouse.down = true; input.mouse.clicked = true;
  });
  window.addEventListener("mouseup", () => { input.mouse.down = false; });
  return input;
};

/* Fold raw keys into driving axes once per frame. */
HL.pollDriving = function (input) {
  const k = input.keys;
  input.steer = (k.KeyA || k.ArrowLeft ? -1 : 0) + (k.KeyD || k.ArrowRight ? 1 : 0);
  input.throttle = (k.KeyW || k.ArrowUp ? 1 : 0);
  input.brake = !!(k.KeyS || k.ArrowDown);
  input.drift = !!(k.ShiftLeft || k.ShiftRight || k.KeyJ);
  return input;
};

HL.takePress = function (input, codes) {
  const i = input.pressed.findIndex(c => codes.includes(c));
  if (i < 0) return null;
  return input.pressed.splice(i, 1)[0];
};

HL.clearPresses = function (input) {
  input.pressed.length = 0;
  input.mouse.clicked = false;
};

HL.pointInRect = function (x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
};
