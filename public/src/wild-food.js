import { between } from "./maths.js";

const EVERY = [22, 36]; // seconds between bits of food turning up
const AWAY = 140; // px at least from the nest, before scaling, so it takes some finding
const KINDS = ["crumbs", "berry", "leaf", "sugar"];
const PICNIC_EVERY = [16, 26]; // seconds between bits falling off the picnic blanket
const ON_BLANKET = 2; // food lying on the blanket at once
const PICNIC = ["crumbs", "crumbs", "sugar", "berry", "honey", "cookie"];

// Food turns up by itself now and then: a seed, a fallen berry or a leaf blown in, well away from
// the nest for the scouts to find, and on the picnic ground whatever falls off the blanket.
export class WildFood {
    #nextIn = 8;
    #picnicIn = 4;

    update(seconds, yard) {
        if (yard.raining) return;
        if ((this.#nextIn -= seconds) <= 0) {
            this.#nextIn = between(EVERY, yard.random);
            this.#turnUp(yard);
        }
        if (yard.blanket && (this.#picnicIn -= seconds) <= 0) {
            this.#picnicIn = between(PICNIC_EVERY, yard.random);
            this.#fallOff(yard);
        }
    }

    #turnUp(yard) {
        const { random, S } = yard;
        if (yard.foods.filter((food) => food.wild && food.bits > 0).length >= yard.traits.wild) return;
        const door = yard.colonies[0].doors[0];
        for (let tries = 0; tries < 20; tries++) {
            const spot = yard.freeSpot(30 * S);
            if (!spot || Math.hypot(spot.x - door.x, spot.y - door.y) < AWAY * S || yard.water.wet(spot.x, spot.y))
                continue;
            yard.place(pick(KINDS, random), spot.x, spot.y).wild = true;
            return;
        }
    }

    #fallOff(yard) {
        const { random, S, blanket } = yard;
        if (yard.foods.filter((food) => food.picnic && food.bits > 0).length >= ON_BLANKET) return;
        for (let tries = 0; tries < 20; tries++) {
            const x = blanket.x + blanket.w * (0.15 + random() * 0.7);
            const y = blanket.y + blanket.h * (0.15 + random() * 0.7);
            if (!yard.free(x, y, 20 * S)) continue;
            const kind = pick(PICNIC, random);
            yard.place(kind, x, y).picnic = true;
            if (kind === "cookie") yard.news("A cookie fell off the blanket!");
            return;
        }
    }
}

function pick(list, random) {
    return list[Math.floor(random() * list.length)];
}
