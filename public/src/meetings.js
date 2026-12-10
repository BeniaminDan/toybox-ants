import { Neighbours } from "./neighbours.js";

const MEET = 6; // px apart at which two ants of one colony stop to touch feelers
const BUMP = 7; // px apart at which ants from two colonies bump into each other

const walking = (ant) => (ant.state === "out" || ant.state === "back") && ant.pause <= 0;

// Ants that meet head on stop and touch feelers. An ant that knows where food is passes it on,
// so news of food spreads through the colony. Ants from rival colonies that meet square up
// instead, and both drop what they carry.
export class Meetings {
    #near;

    constructor(S) {
        this.S = S;
        this.#near = new Neighbours(14 * S);
    }

    update(colonies, width, height, random, scuffle) {
        const S = this.S;
        for (const colony of colonies) {
            this.#near.fill(colony.ants, width, height);
            for (const ant of colony.ants) {
                if (!walking(ant) || ant.calm > 0) continue;
                const other = this.#near.find(
                    ant.x,
                    ant.y,
                    MEET * S,
                    (o) => o !== ant && walking(o) && o.calm === 0 && headOn(ant, o),
                );
                if (!other) continue;
                ant.greet(other, random);
                other.greet(ant, random);
                if (ant.memory && !other.memory) other.memory = { ...ant.memory };
                else if (other.memory && !ant.memory) ant.memory = { ...other.memory };
            }
        }
        if (colonies.length < 2) return;
        const [first, second] = colonies;
        this.#near.fill(first.ants, width, height);
        for (const ant of second.ants) {
            if (!walking(ant) || ant.calm > 0) continue;
            const rival = this.#near.find(ant.x, ant.y, BUMP * S, (o) => walking(o) && o.calm === 0);
            if (rival) scuffle(ant, rival);
        }
    }
}

// Facing each other, more or less.
function headOn(a, b) {
    return Math.cos(a.angle - b.angle) < -0.3;
}
