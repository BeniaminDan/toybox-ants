import { Food } from "./foods.js";
import { drawFood } from "./food-art.js";

// Small pictures of each food, drawn with the toy's own painting code so they match the ground.
export function pictureOf(kind, size) {
    const canvas = document.createElement("canvas");
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    canvas.width = canvas.height = Math.round(size * ratio);
    canvas.className = "food-picture";
    canvas.style.width = canvas.style.height = `${size}px`;
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    ctx.scale((size * ratio) / 40, (size * ratio) / 40); // every picture is drawn in a 40 px box
    PAINT[kind]?.(ctx);
    return canvas;
}

function food(ctx, kind, S, spin = 0.4) {
    const one = new Food(kind, 20, 20, spin);
    one.shown = 1;
    drawFood(ctx, one, S);
}

const PAINT = {
    crumbs: (ctx) => food(ctx, "crumbs", 1.05),
    sugar: (ctx) => food(ctx, "sugar", 1.05, 0.3),
    berry: (ctx) => food(ctx, "berry", 1, 0),
    honey: (ctx) => food(ctx, "honey", 1.1),
    leaf: (ctx) => food(ctx, "leaf", 0.75, -0.7),
    cookie: (ctx) => food(ctx, "cookie", 0.85),
};
