import { TAU, between } from "./maths.js";
import { Ant } from "./ant.js";

const BITS_PER_ANT = 4; // bits of food brought home for each new ant
const HATCH = [4, 10]; // seconds from food to a new ant walking out
const DOOR_EVERY = 70; // a new door is dug each time the colony grows by this many ants
const MAX_DOORS = 4;
const CALLED_OUT = 2; // ants that rush out when one comes home with news of food

// What the colony raises, as chances of a worker, a soldier and a scout.
const RAISE = {
    mix: [0.8, 0.12, 0.08],
    workers: [1, 0, 0],
    soldiers: [0.5, 0.5, 0],
    scouts: [0.6, 0, 0.4],
};

// One door into the nest.
export class Door {
    constructor(x, y, r) {
        this.x = x;
        this.y = y;
        this.r = r;
        this.mound = 0; // grows from 0 to 1 as it's dug
    }
}

// One colony: its ants, the doors to its nest, its smells, and the food it has stored.
export class Colony {
    #towardsAnt = 0;
    #hatching = [];

    constructor({ name, colour, scent, door, start, max, random }) {
        this.name = name;
        this.colour = colour;
        this.scent = scent;
        this.doors = [door];
        this.max = max;
        this.random = random;
        this.raise = "mix";
        this.stored = 0;
        this.ants = [];
        this.maxDoors = MAX_DOORS; // lowered when there's no room left for another
        for (let i = 0; i < start; i++) this.#add(door, true, this.#pickKind());
    }

    get size() {
        return this.ants.length;
    }

    count(kind) {
        return this.ants.reduce((n, ant) => n + (ant.kind === kind), 0);
    }

    // Wants another door once it has grown enough.
    get wantsDoor() {
        return this.doors.length < this.maxDoors && this.ants.length >= DOOR_EVERY * this.doors.length;
    }

    // Food brought home: counts towards new ants, and a couple of resting ants rush out to find more.
    deliver(memory) {
        this.stored++;
        if (memory) {
            const resting = this.ants.filter((ant) => ant.state === "inside").slice(0, CALLED_OUT);
            for (const ant of resting) ant.callOut(memory, this.random);
        }
        if (++this.#towardsAnt < BITS_PER_ANT) return;
        this.#towardsAnt = 0;
        if (this.ants.length + this.#hatching.length < this.max) {
            this.#hatching.push({ wait: between(HATCH, this.random), kind: this.#pickKind() });
        }
    }

    // Raiders carry food off: from the store, and eggs that food was going to hatch. Returns how
    // much they got.
    steal(bits) {
        const taken = Math.min(bits, this.stored);
        this.stored -= taken;
        this.#towardsAnt -= taken;
        while (this.#towardsAnt < 0 && this.#hatching.length) {
            this.#hatching.pop();
            this.#towardsAnt += BITS_PER_ANT;
        }
        this.#towardsAnt = Math.max(0, this.#towardsAnt);
        return taken;
    }

    // Brings a cookie's worth of food in at once.
    deliverMany(bits) {
        for (let i = 0; i < bits; i++) this.deliver(null);
    }

    #pickKind() {
        const [worker, soldier] = RAISE[this.raise] ?? RAISE.mix;
        const roll = this.random();
        if (roll < worker) return "worker";
        return roll < worker + soldier ? "soldier" : "scout";
    }

    // Ticks the eggs; returns the ants that hatched this frame.
    update(seconds) {
        const hatched = [];
        for (let i = this.#hatching.length - 1; i >= 0; i--) {
            const egg = this.#hatching[i];
            egg.wait -= seconds;
            if (egg.wait > 0) continue;
            this.#hatching.splice(i, 1);
            hatched.push(this.#add(this.anyDoor(), false, egg.kind));
        }
        for (const door of this.doors) door.mound = Math.min(1, door.mound + seconds * 0.4);
        return hatched;
    }

    anyDoor() {
        return this.doors[Math.floor(this.random() * this.doors.length)];
    }

    nearestDoor(x, y) {
        let best = this.doors[0];
        let bestDistance = Infinity;
        for (const door of this.doors) {
            const d = (door.x - x) ** 2 + (door.y - y) ** 2;
            if (d < bestDistance) {
                best = door;
                bestDistance = d;
            }
        }
        return best;
    }

    // The first ants start inside and come out one by one; new ones walk straight out.
    #add(door, waiting, kind) {
        const ant = new Ant(this, door.x, door.y, this.random() * TAU, this.random, kind);
        if (waiting) {
            ant.state = "inside";
            ant.rest = this.random() * 6;
        }
        this.ants.push(ant);
        return ant;
    }
}
