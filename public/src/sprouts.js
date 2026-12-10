import { between } from "./maths.js";
import { Food } from "./foods.js";

const COME_UP = [8, 20]; // seconds between new sprouts while there are fewer than the ground holds
const AFTER_RAIN = 60; // seconds after a shower when grass grows twice as fast
const ROOM = 40; // px kept clear round a sprout, before scaling

// Tufts of grass that come up here and there. Ants cut the blades and carry them home, and the
// grass grows back slowly, so it's a steady trickle of food rather than a feast.
export class Sprouts {
    #nextIn = 3;
    #wet = 0;

    constructor(traits) {
        this.traits = traits;
        this.list = [];
    }

    rained() {
        this.#wet = AFTER_RAIN;
        this.#nextIn = Math.min(this.#nextIn, 2);
    }

    update(seconds, yard) {
        this.#wet = Math.max(0, this.#wet - seconds);
        const speed = this.#wet > 0 ? 2 : 1;
        for (const sprout of this.list) sprout.grow((seconds * speed) / this.traits.regrow);
        if (this.list.length >= this.traits.sprouts || yard.raining) return;
        if ((this.#nextIn -= seconds * speed) > 0) return;
        this.#nextIn = between(COME_UP, yard.random);
        this.#comeUp(yard);
    }

    #comeUp(yard) {
        const { S } = yard;
        for (let tries = 0; tries < 20; tries++) {
            const spot = yard.freeSpot(ROOM * S);
            if (!spot || yard.water.wet(spot.x, spot.y) || yard.onBlanket(spot.x, spot.y)) continue;
            if (this.list.some((other) => Math.hypot(other.x - spot.x, other.y - spot.y) < ROOM * S)) continue;
            const sprout = new Food("grass", spot.x, spot.y); // upright, like the grass on the ground
            sprout.bits = 0;
            sprout.grows = true;
            this.list.push(sprout);
            yard.foods.push(sprout);
            return;
        }
    }
}
