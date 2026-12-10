import { TAU, turnTo, between } from "./maths.js";

const FIRST = 70; // seconds into a visit before the first raid can come
const EVERY = [100, 160]; // seconds between raids after that
const SIZE_FROM = 50; // ants the colony needs before anyone thinks it's worth raiding
const WARN = 4; // seconds between the warning and the first raider
const STAGGER = 0.35; // seconds between raiders stepping onto the ground
const SPEED = 34; // px a second a raider marches, before scaling
const REACH = 7; // px apart at which a raider and a defender lock jaws, before scaling
const FIGHT = [1.2, 2.6]; // seconds a fight lasts
const STEAL = 2; // bits of food each raider carries off from the nest
const FLING = 330; // px a second a flicked raider flies off at, before scaling
const TAP = 18; // px from a raider a tap still flicks it, before scaling
const COLOUR = ["#a5432c", "#d07a5a"];

// Raids: now and then a party of red ants marches in from an edge to steal food from the nest.
// Defenders they bump into fight them; soldiers run at them. Each raider that reaches a door
// carries food away. A tap flicks a raider off. Raids grow as the colony does.
export class Raid {
    #nextIn = FIRST;
    #waiting = []; // raiders still to step onto the ground, with how long until they do
    #warned = 0;

    constructor(S, random) {
        this.S = S;
        this.random = random;
        this.party = { name: "Red ants", colour: COLOUR, ants: [] }; // drawn like a colony
        this.fights = [];
        this.count = 0; // raids so far
        this.stolen = 0; // in the raid going on
        this.beaten = 0;
    }

    get on() {
        return this.#warned > 0 || this.party.ants.length > 0 || this.#waiting.length > 0;
    }

    // The nearest raider within reach, for a soldier to run at.
    near(x, y, reach) {
        let best = null;
        let bestDistance = reach;
        for (const raider of this.party.ants) {
            if (raider.state !== "march") continue;
            const d = Math.hypot(raider.x - x, raider.y - y);
            if (d < bestDistance) {
                best = raider;
                bestDistance = d;
            }
        }
        return best;
    }

    // A tap on a raider flicks it away; returns true if one was hit.
    flick(x, y) {
        const raider = this.party.ants.find(
            (one) => one.state !== "flung" && Math.hypot(one.x - x, one.y - y) < TAP * this.S,
        );
        if (!raider) return false;
        this.#endFight(raider);
        const away = Math.atan2(raider.y - y, raider.x - x) + (this.random() - 0.5) * 0.6;
        raider.state = "flung";
        raider.stun = 1.3;
        raider.vx = Math.cos(away) * FLING * this.S;
        raider.vy = Math.sin(away) * FLING * this.S;
        return true;
    }

    clear() {
        for (const fight of this.fights) fight.ant.state = "out";
        this.fights = [];
        this.party.ants = [];
        this.#waiting = [];
        this.#warned = 0;
    }

    // `say` tells the player what's happening; `ended` hears whether a raid was fought off.
    update(seconds, world, say, ended) {
        const colony = world.colonies[0];
        // No raids in the wet: raiders don't swim.
        const ready = !this.on && !world.raining && !world.water.any && colony.size >= SIZE_FROM;
        if (ready && (this.#nextIn -= seconds) <= 0) this.#start(world, say);
        if (this.#warned > 0 && (this.#warned -= seconds) <= 0) this.#warned = 0;
        for (const waiting of this.#waiting) waiting.in -= seconds;
        while (this.#waiting.length && this.#waiting[0].in <= 0 && this.#warned <= 0)
            this.party.ants.push(this.#waiting.shift().raider);

        const wasOn = this.party.ants.length > 0;
        for (const raider of this.party.ants) this.#move(raider, seconds, world);
        this.#meet(colony, world);
        this.#fight(seconds, colony, world);
        this.party.ants = this.party.ants.filter((raider) => !raider.gone);
        if (wasOn && !this.on) ended(this.#end(say));
    }

    #start(world, say) {
        this.#nextIn = between(EVERY, this.random);
        this.count++;
        this.stolen = 0;
        this.beaten = 0;
        const { width: W, height: H, S } = world;
        const side = Math.floor(this.random() * 4);
        const along = 0.2 + this.random() * 0.6;
        const edge = [
            [along * W, -12 * S],
            [W + 12 * S, along * H],
            [along * W, H + 12 * S],
            [-12 * S, along * H],
        ][side];
        const size = Math.min(26, 5 + this.count * 2 + Math.floor(world.colonies[0].size / 40));
        this.#waiting = [];
        for (let i = 0; i < size; i++) {
            const kind = this.random() < 0.3 ? "soldier" : "worker";
            this.#waiting.push({
                in: WARN + i * STAGGER,
                raider: new Raider(edge[0], edge[1], kind, this.random, Math.atan2(H / 2 - edge[1], W / 2 - edge[0])),
            });
        }
        this.#warned = WARN;
        this.edge = { x: edge[0], y: edge[1] };
        const where = ["top", "right", "bottom", "left"][side];
        say(`Red ants are coming from the ${where}! Tap them to flick them away`);
        // The soldiers inside hear the alarm and come out.
        for (const ant of world.colonies[0].ants)
            if (ant.state === "inside" && ant.kind === "soldier") ant.rest = Math.min(ant.rest, this.random() * 1.5);
    }

    #move(raider, seconds, world) {
        const S = this.S;
        raider.step += seconds * 9;
        raider.facing += turnTo(raider.facing, raider.angle) * Math.min(1, seconds * 12);
        if (raider.state === "fight") return;
        if (raider.state === "flung") {
            raider.x += raider.vx * seconds;
            raider.y += raider.vy * seconds;
            const slow = Math.exp(-seconds * 3.5);
            raider.vx *= slow;
            raider.vy *= slow;
            raider.facing += seconds * 14; // tumbling
            raider.angle = raider.facing;
            if ((raider.stun -= seconds) <= 0) raider.state = raider.load ? "home" : "march";
            raider.gone = offScreen(raider, world, 30 * S);
            return;
        }
        let target;
        if (raider.state === "home") target = this.edge;
        else target = world.colonies[0].nearestDoor(raider.x, raider.y);
        // March in a wavy column, like real raiders.
        const wave = Math.sin(raider.step * 0.15 + raider.seed) * 0.5;
        raider.angle +=
            turnTo(raider.angle, Math.atan2(target.y - raider.y, target.x - raider.x) + wave) *
            Math.min(1, seconds * 4);
        const speed = SPEED * S * (raider.kind === "soldier" ? 0.9 : 1) * (raider.load ? 0.85 : 1);
        raider.lastX = raider.x;
        raider.lastY = raider.y;
        raider.x += Math.cos(raider.angle) * speed * seconds;
        raider.y += Math.sin(raider.angle) * speed * seconds;
        if (raider.state === "home") {
            raider.gone =
                Math.hypot(this.edge.x - raider.x, this.edge.y - raider.y) < 14 * S || offScreen(raider, world, 30 * S);
            return;
        }
        world.collide(raider);
        if (Math.hypot(target.x - raider.x, target.y - raider.y) < target.r * 1.4) {
            const taken = world.colonies[0].steal(STEAL);
            this.stolen += taken;
            raider.load = taken ? "crumbs" : null;
            raider.state = "home";
            raider.angle += Math.PI;
        }
    }

    // A raider that bumps into a defender locks jaws with it.
    #meet(colony, world) {
        const reach = REACH * this.S;
        for (const raider of this.party.ants) {
            if (raider.state !== "march" && raider.state !== "home") continue;
            for (const ant of colony.ants) {
                if ((ant.state !== "out" && ant.state !== "back") || ant.pause > 0) continue;
                if (Math.abs(ant.x - raider.x) > reach || Math.abs(ant.y - raider.y) > reach) continue;
                if (Math.hypot(ant.x - raider.x, ant.y - raider.y) > reach) continue;
                world.spill(ant);
                ant.state = "fight";
                raider.state = "fight";
                const length = between(FIGHT, this.random);
                const angle = Math.atan2(raider.y - ant.y, raider.x - ant.x);
                this.fights.push({
                    raider,
                    ant,
                    angle,
                    left: length,
                    x: (ant.x + raider.x) / 2,
                    y: (ant.y + raider.y) / 2,
                });
                break;
            }
        }
    }

    // Two ants tumbling about, jaws locked, until one gives in.
    #fight(seconds, colony, world) {
        const S = this.S;
        for (const fight of this.fights) {
            const { raider, ant } = fight;
            fight.left -= seconds;
            const t = fight.left * 9;
            const a = fight.angle + Math.sin(t) * 0.8;
            for (const [one, side] of [
                [raider, 1],
                [ant, -1],
            ]) {
                one.x = fight.x + Math.cos(a) * 3.2 * S * side + Math.sin(t * 1.7) * S;
                one.y = fight.y + Math.sin(a) * 3.2 * S * side;
                one.angle = a + (side > 0 ? Math.PI : 0);
                one.step += seconds * 20;
            }
            if (this.random() < seconds * 3) world.effects.add("puff", fight.x, fight.y, this.random() * TAU, 0.5);
            if (fight.left > 0) continue;
            const odds = (ant.kind === "soldier" ? 0.68 : 0.4) - (raider.kind === "soldier" ? 0.15 : 0);
            const loser = this.random() < odds ? raider : ant;
            const winner = loser === raider ? ant : raider;
            world.fallen.add(loser, loser === raider ? COLOUR[0] : colony.colour[0]);
            if (loser === raider) {
                raider.gone = true;
                this.beaten++;
                ant.state = "out";
                ant.calm = 1;
            } else {
                colony.ants.splice(colony.ants.indexOf(ant), 1);
                winner.state = winner.load ? "home" : "march";
            }
        }
        this.fights = this.fights.filter((fight) => fight.left > 0);
    }

    #endFight(raider) {
        const fight = this.fights.find((one) => one.raider === raider);
        if (!fight) return;
        fight.ant.state = "out";
        fight.ant.calm = 1;
        this.fights = this.fights.filter((one) => one !== fight);
    }

    // Fought off if nothing was stolen.
    #end(say) {
        if (this.stolen === 0) say("You fought off the raid!");
        else say(`The raiders got away with ${this.stolen} food`);
        return this.stolen === 0;
    }

    // Where the raiders will come in, pulsing while they're on their way.
    draw(ctx) {
        const S = this.S;
        if (this.#warned > 0 || this.#waiting.length) {
            const pulse = (this.#warned * 1.5) % 1;
            ctx.strokeStyle = `rgba(180,67,44,${0.25 + pulse * 0.5})`;
            ctx.lineWidth = 3 * S;
            ctx.beginPath();
            ctx.arc(this.edge.x, this.edge.y, (26 + (1 - pulse) * 16) * S, 0, TAU);
            ctx.stroke();
        }
    }
}

// One red ant of a raiding party, shaped so the ant painter can draw it.
class Raider {
    constructor(x, y, kind, random, angle) {
        this.x = this.lastX = x;
        this.y = this.lastY = y;
        this.kind = kind;
        this.size = (kind === "soldier" ? 1.3 : 1.05) * (1 + random() * 0.15);
        this.angle = this.facing = angle;
        this.step = random() * TAU;
        this.seed = random() * TAU;
        this.state = "march"; // "march", "fight", "home" with loot, or "flung" by a finger
        this.load = null;
        this.visible = true;
        this.gone = false;
        this.stun = 0;
        this.vx = 0;
        this.vy = 0;
        this.radius = 4;
    }

    bite() {} // soldiers just run at raiders; the fight starts when they touch
}

function offScreen(raider, world, margin) {
    return (
        raider.x < -margin || raider.y < -margin || raider.x > world.width + margin || raider.y > world.height + margin
    );
}
