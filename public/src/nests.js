import { TAU } from "./maths.js";
import { Scent } from "./scent.js";
import { Colony, Door } from "./colony.js";
import { Trails } from "./trails.js";

const KINDS = {
    black: { name: "Black ants", colour: ["#2b2320", "#5a4a40"], trail: [92, 62, 34] },
    red: { name: "Red ants", colour: ["#a5432c", "#d07a5a"], trail: [150, 70, 40] },
};

// The colonies, each with its first door: one in the middle, or two rivals, one each side.
export function makeColonies({ width, height, S, rivals, random, cell }) {
    return nestSites(width, height, S, rivals).map(({ x, y, kind }) => {
        const scent = new Scent(width, height, cell);
        const { name, colour, trail } = KINDS[kind];
        const door = new Door(x, y, 7 * S);
        door.mound = 1;
        const start = rivals ? 40 : 60;
        const colony = new Colony({ name, colour, scent, door, start, max: rivals ? 180 : 300, random });
        colony.trails = new Trails(scent, trail);
        colony.passed = 0; // milestones already told (the yard skips those it starts past)
        colony.flownAt = -Infinity; // when its last wedding flight was
        colony.heap = null; // where it piles its fallen, chosen when first needed
        return colony;
    });
}

function nestSites(W, H, S, rivals) {
    const middleY = (H - 40 * S) / 2;
    if (!rivals) return [{ x: W / 2, y: middleY, kind: "black" }];
    if (W >= H) {
        return [
            { x: W * 0.22, y: middleY, kind: "black" },
            { x: W * 0.78, y: middleY, kind: "red" },
        ];
    }
    return [
        { x: W / 2, y: H * 0.2, kind: "black" },
        { x: W / 2, y: H * 0.72, kind: "red" },
    ];
}

// Where a colony keeps its rubbish heap: a free spot a little way from the nest, chosen once.
export function heapOf(colony, yard) {
    const { S, random } = yard;
    const door = colony.doors[0];
    for (let tries = 0; tries < 40 && !colony.heap; tries++) {
        const a = random() * TAU;
        const d = (110 + random() * 60) * S;
        const x = door.x + Math.cos(a) * d;
        const y = door.y + Math.sin(a) * d;
        if (yard.free(x, y, 20 * S)) colony.heap = { x, y };
    }
    colony.heap ??= { x: door.x + 60 * S, y: door.y + 60 * S };
    return colony.heap;
}

// Another door a little way from the first, somewhere dry and clear; null if there's no room.
export function newDoor(colony, yard) {
    const { S, random } = yard;
    const first = colony.doors[0];
    for (let tries = 0; tries < 40; tries++) {
        const a = random() * TAU;
        const d = (55 + random() * 45) * S;
        const x = first.x + Math.cos(a) * d;
        const y = first.y + Math.sin(a) * d;
        const clear = colony.doors.every((door) => Math.hypot(door.x - x, door.y - y) > 45 * S);
        if (clear && yard.free(x, y, 10 * S) && !yard.water.wet(x, y)) return new Door(x, y, 7 * S);
    }
    return null;
}
