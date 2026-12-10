import { FOODS } from "./foods.js";

const SHADOW = "rgba(70,45,20,0.22)";
const LEAF_DARK = "#4f7a3a";
const HONEY = ["#e8a630", "#f5cf6b"];
const SOIL = "#9a7448"; // a grain dug out of the nest
const LEGS = [0.75, 1.6, 2.4]; // radians from the head for the front, middle and back legs

// Adds an ellipse to the current path without a line joining it to the last shape.
function oval(ctx, x, y, rx, ry, angle) {
    ctx.moveTo(x + Math.cos(angle) * rx, y + Math.sin(angle) * rx);
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
}

// Every ant from above, in a few big batches: all the shadows, then legs, then bodies, then what
// they carry. Hundreds of ants cost a handful of draw calls this way, which phones need.
export function drawAntsFromAbove(ctx, colonies, S) {
    ctx.fillStyle = SHADOW;
    ctx.beginPath();
    for (const colony of colonies) {
        for (const ant of colony.ants) {
            if (!ant.visible) continue;
            const k = S * ant.size;
            oval(ctx, ant.x + 1.2 * S, ant.y + 1.8 * S, 6.2 * k, 2.6 * k, ant.facing);
        }
    }
    ctx.fill();

    for (const colony of colonies) {
        const [body, light] = colony.colour;
        ctx.strokeStyle = body;
        ctx.lineWidth = 0.9 * S;
        ctx.lineCap = "butt";
        ctx.beginPath();
        for (const ant of colony.ants) if (ant.visible) addLegs(ctx, ant, S * ant.size);
        ctx.stroke();

        ctx.fillStyle = body;
        ctx.beginPath();
        for (const ant of colony.ants) if (ant.visible) addBody(ctx, ant, S * ant.size);
        ctx.fill();

        ctx.fillStyle = light;
        ctx.beginPath();
        for (const ant of colony.ants) {
            if (!ant.visible || ant.load === "honey") continue;
            const k = S * ant.size;
            const c = Math.cos(ant.facing);
            const s = Math.sin(ant.facing);
            oval(
                ctx,
                ant.x - c * 3.8 * k + s * 0.7 * k,
                ant.y - s * 3.8 * k - c * 0.7 * k,
                1.1 * k,
                0.6 * k,
                ant.facing,
            );
        }
        ctx.fill();
    }
    for (const colony of colonies) drawLoads(ctx, colony.ants, S);
}

function addLegs(ctx, ant, k) {
    const c = Math.cos(ant.facing);
    const s = Math.sin(ant.facing);
    const hipX = ant.x + c * 0.4 * k;
    const hipY = ant.y + s * 0.4 * k;
    for (let pair = 0; pair < 3; pair++) {
        for (const side of [-1, 1]) {
            const swing = Math.sin(ant.step + pair * Math.PI + (side > 0 ? Math.PI : 0)) * 0.32;
            const a = ant.facing + side * (LEGS[pair] + swing);
            ctx.moveTo(hipX, hipY);
            ctx.lineTo(hipX + Math.cos(a) * 4.3 * k, hipY + Math.sin(a) * 4.3 * k);
        }
    }
    // Feelers, waving a little as it walks.
    const headX = ant.x + c * 3.9 * k;
    const headY = ant.y + s * 3.9 * k;
    for (const side of [-1, 1]) {
        const a = ant.facing + side * (0.5 + Math.sin(ant.step * 0.5 + side) * 0.12);
        ctx.moveTo(headX, headY);
        ctx.lineTo(headX + Math.cos(a) * 3.4 * k, headY + Math.sin(a) * 3.4 * k);
    }
}

// Soldiers have big square heads for biting; scouts are slim.
const SHAPES = {
    worker: { belly: [3, 2.15], head: [2.9, 1.7, 1.55] },
    soldier: { belly: [2.8, 2.05], head: [3.2, 2.2, 2.25] },
    scout: { belly: [3.1, 1.7], head: [2.9, 1.6, 1.35] },
};

function addBody(ctx, ant, k) {
    const c = Math.cos(ant.facing);
    const s = Math.sin(ant.facing);
    const { x, y, facing: angle } = ant;
    const { belly, head } = SHAPES[ant.kind];
    oval(ctx, x - c * 3.4 * k, y - s * 3.4 * k, belly[0] * k, belly[1] * k, angle);
    oval(ctx, x, y, 1.9 * k, 1.15 * k, angle);
    oval(ctx, x + c * head[0] * k, y + s * head[0] * k, head[1] * k, head[2] * k, angle);
}

function drawLoads(ctx, ants, S) {
    for (const ant of ants) {
        if (!ant.visible || !ant.load) continue;
        const k = S * ant.size;
        const c = Math.cos(ant.facing);
        const s = Math.sin(ant.facing);
        if (ant.load === "honey") {
            // A full crop: the belly swells up amber.
            ctx.fillStyle = HONEY[0];
            ctx.beginPath();
            oval(ctx, ant.x - c * 3.9 * k, ant.y - s * 3.9 * k, 3.7 * k, 2.8 * k, ant.facing);
            ctx.fill();
            ctx.fillStyle = HONEY[1];
            ctx.beginPath();
            oval(ctx, ant.x - c * 4.4 * k + s * k, ant.y - s * 4.4 * k - c * k, 1.4 * k, 0.8 * k, ant.facing);
            ctx.fill();
        } else if (ant.load === "leaf") {
            // A piece of leaf held up like a sail, swaying as it walks.
            const sway = ant.facing + 0.5 + Math.sin(ant.step * 0.5) * 0.15;
            const x = ant.x + c * 3 * k;
            const y = ant.y + s * 3 * k;
            ctx.fillStyle = FOODS.leaf.colour;
            ctx.beginPath();
            oval(ctx, x, y, 5 * k, 3.2 * k, sway);
            ctx.fill();
            ctx.strokeStyle = LEAF_DARK;
            ctx.lineWidth = 0.7 * S;
            ctx.beginPath();
            ctx.moveTo(x - Math.cos(sway) * 4 * k, y - Math.sin(sway) * 4 * k);
            ctx.lineTo(x + Math.cos(sway) * 4 * k, y + Math.sin(sway) * 4 * k);
            ctx.stroke();
        } else if (ant.load === "grass") {
            // A long blade carried crosswise, bobbing.
            const turn = ant.facing + 1.2 + Math.sin(ant.step * 0.5) * 0.12;
            ctx.fillStyle = FOODS.grass.colour;
            ctx.beginPath();
            oval(ctx, ant.x + c * 4 * k, ant.y + s * 4 * k, 6.5 * k, 1.1 * k, turn);
            ctx.fill();
        } else if (ant.load === "body") {
            // A fallen nestmate held in the jaws, curled up.
            const x = ant.x + c * 7 * k;
            const y = ant.y + s * 7 * k;
            ctx.fillStyle = ant.carried;
            ctx.beginPath();
            oval(ctx, x, y, 2.2 * k, 1.7 * k, ant.facing + 1.3);
            oval(ctx, x + s * 1.8 * k, y - c * 1.8 * k, 1.4 * k, 1.2 * k, ant.facing + 1.3);
            ctx.fill();
        } else {
            ctx.fillStyle = ant.load === "grain" ? SOIL : FOODS[ant.load].colour;
            ctx.beginPath();
            ctx.arc(ant.x + c * 5.6 * k, ant.y + s * 5.6 * k, 1.8 * k, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
