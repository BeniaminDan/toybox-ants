import { clamp } from "./maths.js";

const TEAM_SPEED = 16; // px a second a full team drags a cookie, before scaling
const BORED = 30; // seconds an ant pulls at a cookie that won't budge before it gives up

// Moves a cookie (or a caught creature) with the team round it: each ant pulls towards its own
// nest. Returns the colony that got it home, if it arrived this frame.
export function pullCookie(food, seconds, yard) {
    const { S } = yard;
    const step = food.pull(seconds, TEAM_SPEED * S, (ant) => ant.colony.nearestDoor(food.x, food.y));
    const moved = Math.hypot(step.x, step.y);
    const x = clamp(food.x + step.x, 20 * S, yard.width - 20 * S);
    const y = clamp(food.y + step.y, 20 * S, yard.height - 20 * S);
    // A cookie only crosses water over a bridge.
    if (!yard.water.wet(x, y) || yard.bridges.holds(x, y)) {
        food.x = x;
        food.y = y;
    }
    food.stuck = moved < 2 * S * seconds && food.team.length > 4 ? food.stuck + seconds : 0;
    if (food.stuck > 2) {
        // Wiggle it free: a team that's stuck at a puddle's edge shuffles sideways.
        const a = yard.random() * Math.PI * 2;
        food.x += Math.cos(a) * 4 * S;
        food.y += Math.sin(a) * 4 * S;
        food.stuck = 0;
    }
    const r = food.radius * S;
    for (const ant of food.team) {
        ant.x = food.x + Math.cos(ant.slot) * (r + 3 * S * ant.size);
        ant.y = food.y + Math.sin(ant.slot) * (r + 3 * S * ant.size);
        ant.angle = ant.slot + Math.PI;
        ant.step += moved * 0.5 + seconds * 2;
        ant.trip += seconds;
    }
    for (const colony of yard.colonies) colony.scent.lay(colony.scent.food, food.x, food.y, seconds * 0.4);
    for (const ant of food.team) if (ant.trip > BORED && moved < S * seconds) ant.letGo();
    food.team = food.team.filter((ant) => ant.state === "team");

    for (const colony of yard.colonies) {
        const door = colony.nearestDoor(food.x, food.y);
        if (Math.hypot(door.x - food.x, door.y - food.y) > door.r + r * 0.6) continue;
        colony.deliverMany(food.bits);
        food.bits = 0;
        for (const ant of food.team) {
            ant.food = null;
            ant.state = "inside";
            ant.rest = 1 + yard.random() * 2;
            ant.x = door.x;
            ant.y = door.y;
        }
        food.team = [];
        return { colony, door };
    }
    return null;
}
