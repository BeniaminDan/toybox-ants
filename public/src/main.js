import { AntsToy } from "./toy.js";
import { RATIO, lowerRatio } from "./canvas.js";

const SLOW = 1 / 45; // seconds: frames slower than this on average mean the screen is too sharp to keep up
const canvas = document.getElementById("ground");
const ctx = canvas.getContext("2d");
const toy = new AntsToy(document.body, canvas);

// Keeps the canvas as sharp as the screen, and tells the toy its new size.
function fit() {
    canvas.width = Math.round(innerWidth * RATIO);
    canvas.height = Math.round(innerHeight * RATIO);
    toy.resize(innerWidth, innerHeight);
}

// Watches how long frames take, a couple of seconds at a time, and trades a little sharpness
// for smoothness when they're too slow.
const pace = { frames: 0, time: 0 };
function watch(seconds) {
    if (document.hidden) return;
    pace.frames++;
    pace.time += seconds;
    if (pace.frames < 120) return;
    if (pace.time / pace.frames > SLOW && lowerRatio()) fit();
    pace.frames = 0;
    pace.time = 0;
}

let last = performance.now();
function frame(now) {
    requestAnimationFrame(frame); // first, so one bad frame can't stop the toy
    const raw = (now - last) / 1000;
    const seconds = Math.min(0.05, Math.max(0, raw)); // a long pause doesn't fling everything
    last = now;
    if (raw > 0 && raw < 0.25) watch(raw);
    ctx.setTransform(RATIO, 0, 0, RATIO, 0, 0);
    try {
        toy.frame(seconds);
    } catch (error) {
        console.error(error);
    }
}

addEventListener("resize", fit);
fit();
requestAnimationFrame(frame);
