import { between } from "./maths.js";
import { Rain } from "./rain.js";

const SHOWER_EVERY = [150, 240]; // seconds between showers that come by themselves
const PUDDLE_EVERY = [1.6, 3.2]; // seconds between puddles while it rains
const PUDDLE_SIZE = [7, 14]; // px, a puddle's radius before scaling
// Less movement asked for: no splashes all over the screen, and no showers out of the blue.
const CALM = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// The weather: a shower now and then, or when asked for, leaving a few small puddles behind.
export class Weather {
    #showerIn;
    #puddleIn = 0;

    constructor(random) {
        this.random = random;
        this.rain = new Rain();
        this.#showerIn = between(SHOWER_EVERY, random);
    }

    get raining() {
        return this.rain.falling;
    }

    start(say) {
        if (this.raining) return;
        this.rain.start();
        say("Here comes the rain");
    }

    // The yard gives the room, the water and somewhere free for a puddle. Returns true on the frame
    // a shower ends.
    update(seconds, yard) {
        const was = this.raining;
        this.rain.update(seconds, yard.width, yard.height, CALM ? null : yard.effects, this.random);
        if (this.raining && (this.#puddleIn -= seconds) <= 0) {
            this.#puddleIn = between(PUDDLE_EVERY, this.random);
            const spot = yard.freeSpot(30 * yard.S);
            if (spot) yard.water.puddle(spot.x, spot.y, between(PUDDLE_SIZE, this.random) * yard.S, this.random);
        }
        // Never in the middle of a raid: raiders stay away in the wet, so it would just end.
        if (!CALM && (this.#showerIn -= seconds) <= 0 && !yard.raid?.on) {
            this.#showerIn = between(SHOWER_EVERY, this.random);
            this.start(yard.news);
        }
        return was && !this.raining;
    }

    draw(ctx, width, height) {
        this.rain.draw(ctx, width, height);
    }
}
