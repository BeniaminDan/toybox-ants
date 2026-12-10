import { turnTo } from "./maths.js";

// Ants don't swim. One that walks into water steps back and turns to follow the shore; if it was
// going somewhere, it counts towards a bridge there. One caught by new water paddles out, and one
// on a bridge walks along it.
export function keepDry(ant, water, bridges, random) {
    if (!water.wet(ant.x, ant.y)) return;
    const bridge = bridges.crossing(ant.x, ant.y);
    if (bridge) {
        const ahead = Math.abs(turnTo(ant.angle, bridge.angle)) < Math.PI / 2 ? bridge.angle : bridge.angle + Math.PI;
        ant.angle += turnTo(ant.angle, ahead) * 0.3;
        return;
    }
    if (water.wet(ant.lastX, ant.lastY)) {
        const out = water.wayOut(ant.x, ant.y, ant.angle);
        ant.x = ant.lastX + (ant.x - ant.lastX) * 0.4;
        ant.y = ant.lastY + (ant.y - ant.lastY) * 0.4;
        if (out !== null) ant.angle += turnTo(ant.angle, out) * 0.5;
        return;
    }
    if (ant.load || ant.memory || ant.state === "back") bridges.blocked(ant);
    const out = water.shore(ant.x, ant.y) ?? ant.angle + Math.PI;
    ant.x = ant.lastX;
    ant.y = ant.lastY;
    const side =
        Math.abs(turnTo(ant.angle, out + Math.PI / 2)) < Math.abs(turnTo(ant.angle, out - Math.PI / 2)) ? 1 : -1;
    ant.angle = out + side * (Math.PI / 2 - 0.25) + (random() - 0.5) * 0.2;
}
