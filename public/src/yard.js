import { TAU, clamp } from "./maths.js";
import { offscreen } from "./canvas.js";
import { makeColonies, heapOf, newDoor } from "./nests.js";
import { Food, FOODS } from "./foods.js";
import { Water } from "./water.js";
import { Bridges } from "./bridges.js";
import { Visitors } from "./visitors.js";
import { Meetings } from "./meetings.js";
import { Raid } from "./raid.js";
import { Fallen } from "./fallen.js";
import { Marks } from "./marks.js";
import { Flight, FLIGHT_FROM } from "./flight.js";
import { pullCookie } from "./cookie.js";
import { Weather } from "./weather.js";
import { keepDry } from "./shore.js";
import { Effects } from "./effects.js";
import { WildFood } from "./wild-food.js";
import { Sprouts } from "./sprouts.js";
import { traitsOf } from "./grounds.js";
import { paintGround } from "./ground.js";
import { drawDoor } from "./nest-art.js";
import { drawAntsFromAbove } from "./ant-art.js";
import { drawFood } from "./food-art.js";

const CELL = 5; // px per smell and water cell
const EDGE = 6; // px ants keep from the screen's edge
const FADE = 0.07; // how fast smells fade, per second
const RAIN_FADE = 1.4; // and in the rain
const FLIGHT_GAP = 150; // seconds at least between one colony's wedding flights
const MAX_FOOD = 14; // things to eat lying about at once, not counting grass
const MILESTONES = [50, 100, 150, 200, 250, 300];

// The ground from above with one colony, or two that compete for the same food, and everything
// that happens there: food, puddles, visitors, raids and the weather.
export class Yard {
    #base = null;

    // `shown(x, y)` says if a spot can be seen and is clear of the buttons and the toolbar.
    constructor({ width, height, S, look, rivals, random, news, shown }) {
        Object.assign(this, { width, height, S, look, rivals, random, news, shown });
        this.traits = traitsOf(look);
        this.foods = [];
        this.water = new Water(width, height, CELL, S);
        this.bridges = new Bridges(S);
        this.visitors = new Visitors(random);
        this.meetings = new Meetings(S);
        this.raid = rivals ? null : new Raid(S, random);
        this.fallen = new Fallen();
        this.marks = new Marks();
        this.flight = new Flight(S, random);
        this.weather = new Weather(random);
        this.effects = new Effects();
        this.wild = new WildFood();
        this.sprouts = new Sprouts(this.traits);
        this.showTrails = true;
        this.stats = {
            dropped: 0,
            home: 0,
            sips: 0,
            cookies: 0,
            bridges: 0,
            caught: 0,
            flights: 0,
            tidied: 0,
            raids: 0,
            flicked: 0,
            ants: 0,
            soldiers: 0,
        };

        this.colonies = makeColonies({ width, height, S, rivals, random, cell: CELL });
        for (const colony of this.colonies) colony.passed = MILESTONES.filter((size) => size <= colony.size).length;
        const { x, y } = this.colonies[0].doors[0];
        ({ canvas: this.ground, blanket: this.blanket } = paintGround(
            look,
            width,
            height,
            S,
            { x, y, r: 110 * S },
            random,
        ));
        this.#paintBase();
        this.#firstFood();
    }

    // Is a spot on screen, clear of the corner buttons and the toolbar, and away from the nests?
    free(x, y, room) {
        if (x < 0 || x > this.width || y < 0 || y > this.height || !this.shown(x, y)) return false;
        for (const colony of this.colonies ?? []) {
            for (const door of colony.doors) if (Math.hypot(door.x - x, door.y - y) < room + 30 * this.S) return false;
        }
        return true;
    }

    onBlanket(x, y) {
        const b = this.blanket;
        return b !== null && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
    }

    freeSpot(room) {
        for (let tries = 0; tries < 50; tries++) {
            const x = this.random() * this.width;
            const y = this.random() * this.height;
            if (this.free(x, y, room)) return { x, y };
        }
        return null;
    }

    // The ground with what the ants have left on it for good: soil they dug out, the rubbish heap.
    #paintBase() {
        this.#base ??= offscreen(this.width, this.height);
        const { ctx } = this.#base;
        ctx.drawImage(this.ground, 0, 0, this.width, this.height);
        this.marks.paintAll(ctx, this.S);
    }

    // Something to eat already lying about, so the colony is busy from the start.
    #firstFood() {
        if (this.rivals) {
            const [a, b] = this.colonies.map((colony) => colony.doors[0]);
            this.place("cookie", (a.x + b.x) / 2, (a.y + b.y) / 2);
        }
        for (const kind of this.rivals ? ["crumbs"] : ["crumbs", "leaf"]) {
            const spot = this.freeSpot(Math.min(this.width, this.height) * 0.18);
            if (spot) this.place(kind, spot.x, spot.y);
        }
    }

    get raining() {
        return this.weather.raining;
    }

    // ----- What ants ask of the world -----

    foodNear(ant, range) {
        let best = null;
        let bestDistance = range;
        for (const food of this.foods) {
            if (!food.edible || (food.team && !food.canJoin()) || this.water.wet(food.x, food.y)) continue;
            const d = Math.hypot(food.x - ant.x, food.y - ant.y);
            if (d < bestDistance) {
                best = food;
                bestDistance = d;
            }
        }
        return best;
    }

    // Something for an ant to go for: a creature, or for a soldier a raider too.
    targetNear(ant, reach, soldier) {
        const prey = this.visitors.preyNear(ant.x, ant.y, reach, soldier);
        return prey ?? (soldier ? this.raid?.near(ant.x, ant.y, reach) : null) ?? null;
    }

    // A fallen ant for a worker to carry off.
    fallenNear(ant, reach) {
        return this.fallen.near(ant.x, ant.y, reach);
    }

    pickUp(ant, body) {
        this.fallen.take(body);
        const heap = heapOf(ant.colony, this);
        const a = this.random() * TAU;
        const d = this.random() * 9 * this.S;
        ant.tidy(body.colour, { x: heap.x + Math.cos(a) * d, y: heap.y + Math.sin(a) * d });
    }

    // Soil or a fallen ant, put down for good: painted straight onto the ground.
    putDown(ant) {
        const kind = ant.load === "grain" ? "soil" : ant.carried;
        if (!kind) return;
        this.marks.add(this.#base.ctx, this.S, ant.x, ant.y, this.random() * TAU, kind);
        if (kind !== "soil") this.stats.tidied++;
    }

    // An ant killed in a fight drops where it is.
    kill(ant) {
        const colony = ant.colony;
        const at = colony.ants.indexOf(ant);
        if (at < 0) return;
        colony.ants.splice(at, 1);
        ant.state = "dead";
        this.fallen.add(ant, colony.colour[0]);
        this.effects.add("puff", ant.x, ant.y, this.random() * TAU, 0.5);
    }

    // Where a spider likes to lurk: near the busiest food trail, or near the nest.
    busySpot() {
        const food = this.foods.find((f) => f.edible);
        const door = this.colonies[0].doors[0];
        const from = food ?? door;
        return {
            x: (from.x + door.x) / 2 + (this.random() - 0.5) * 60 * this.S,
            y: (from.y + door.y) / 2 + (this.random() - 0.5) * 60 * this.S,
        };
    }

    delivered(ant) {
        ant.colony.deliver(ant.memory);
        this.stats.home++;
        if (ant.load === "honey") this.stats.sips++;
    }

    collide(ant) {
        const { width: W, height: H } = this;
        if (ant.x < EDGE || ant.x > W - EDGE) ant.angle = Math.PI - ant.angle + (this.random() - 0.5) * 0.6;
        if (ant.y < EDGE || ant.y > H - EDGE) ant.angle = -ant.angle + (this.random() - 0.5) * 0.6;
        ant.x = clamp(ant.x, EDGE, W - EDGE);
        ant.y = clamp(ant.y, EDGE, H - EDGE);
        if (this.water.any) keepDry(ant, this.water, this.bridges, this.random);
        if (ant.kind !== "soldier") this.visitors.scare(ant, this);
    }

    // Whatever an ant was carrying falls where it stands, for anyone to pick up.
    spill(ant) {
        const load = ant.drop();
        if (!load) return;
        const bit = new Food(load, ant.x, ant.y, this.random() * TAU);
        bit.bits = 1;
        this.foods.push(bit);
    }

    // ----- What the player does -----

    drop(kind, x, y) {
        this.stats.dropped++;
        return this.place(kind, x, y);
    }

    // Puts food down. Too much about, and the oldest food nobody is pulling goes.
    place(kind, x, y) {
        const lying = this.foods.filter((food) => !food.grows);
        const oldest = this.foods.findIndex((food) => !food.team?.length && !food.grows);
        if (lying.length >= MAX_FOOD && oldest >= 0) this.foods.splice(oldest, 1);
        const food = new Food(kind, x, y, this.random() * TAU);
        food.fall = 1; // lands with a little bounce
        this.foods.push(food);
        return food;
    }

    // Taps on a raider flick it away, and taps on a visitor send it off, instead of dropping anything.
    poke(x, y) {
        if (this.raid?.flick(x, y)) {
            this.stats.flicked++;
            return true;
        }
        return this.visitors.shoo(x, y) !== null;
    }

    setRaise(raise) {
        for (const colony of this.colonies) colony.raise = raise;
    }

    // A shower: ants run home, and the rain leaves a few small puddles.
    startRain() {
        this.weather.start(this.news);
    }

    clear() {
        this.foods = this.foods.filter((food) => food.grows);
        this.water.clear();
        this.marks.clear();
        this.flight.clear();
        this.bridges.clear();
        this.raid?.clear();
        this.fallen.clear();
        this.#paintBase();
        for (const colony of this.colonies) {
            colony.scent.food.fill(0);
            colony.scent.home.fill(0);
            for (const ant of colony.ants) {
                if (ant.state === "team") ant.letGo();
                ant.memory = null;
            }
        }
    }

    // ----- Each frame -----

    update(seconds) {
        if (this.weather.update(seconds, this)) this.#afterRain();
        this.water.update(seconds);

        for (const colony of this.colonies) {
            colony.scent.fade(seconds, this.raining ? RAIN_FADE : FADE);
            for (const ant of colony.ants) ant.update(seconds, this);
            for (const ant of colony.update(seconds)) this.effects.add("ring", ant.x, ant.y, 12 * this.S, 0.7);
            if (colony.wantsDoor) this.#digDoor(colony);
            this.#milestones(colony);
        }
        for (const food of this.foods) {
            food.fall = Math.max(0, food.fall - seconds * 4);
            if (food.team && food.bits > 0) this.#cookie(food, seconds);
            food.ease(seconds);
        }
        this.foods = this.foods.filter((food) => !food.gone);
        for (const bridge of this.bridges.update(seconds, this.water, this.random)) {
            this.stats.bridges++;
            this.effects.add(
                "ring",
                (bridge.from.x + bridge.to.x) / 2,
                (bridge.from.y + bridge.to.y) / 2,
                26 * this.S,
                0.9,
            );
            if (this.stats.bridges === 1) this.news("They made a bridge of ants!");
        }
        this.meetings.update(this.colonies, this.width, this.height, this.random, (a, b) => this.#scuffle(a, b));
        this.visitors.update(seconds, this);
        this.fallen.update(seconds);
        this.flight.update(seconds, this.width, this.height);
        this.raid?.update(seconds, this, this.news, (won) => won && this.stats.raids++);
        this.wild.update(seconds, this);
        this.sprouts.update(seconds, this);
        this.effects.update(seconds);
        this.#count();
    }

    #count() {
        const { stats, colonies } = this;
        stats.ants = Math.max(...colonies.map((colony) => colony.size));
        stats.soldiers = Math.max(...colonies.map((colony) => colony.count("soldier")));
    }

    // After rain, a big enough colony sends its young winged queens and males up into the air.
    #afterRain() {
        this.sprouts.rained();
        const now = performance.now() / 1000;
        for (const colony of this.colonies) {
            if (colony.size < FLIGHT_FROM || now - colony.flownAt < FLIGHT_GAP) continue;
            colony.flownAt = now;
            this.flight.start(colony);
            this.stats.flights++;
            this.news(this.rivals ? `${colony.name}: a wedding flight!` : "A wedding flight! Young queens fly off");
        }
    }

    #cookie(food, seconds) {
        const arrived = pullCookie(food, seconds, this);
        if (!arrived) return;
        const name = FOODS[food.kind].label.toLowerCase();
        if (food.kind === "cookie") this.stats.cookies++;
        this.effects.add("ring", arrived.door.x, arrived.door.y, 30 * this.S, 0.9);
        if (this.rivals) this.news(`${arrived.colony.name} got the ${name}`);
        else this.news(food.body ? `They dragged the ${name} home!` : "Cookie home!");
    }

    #digDoor(colony) {
        const door = newDoor(colony, this);
        if (!door) {
            colony.maxDoors = colony.doors.length; // no room for another
            return;
        }
        colony.doors.push(door);
        this.effects.add("ring", door.x, door.y, 22 * this.S, 1);
        this.news(this.rivals ? `${colony.name} dug a new door` : "The colony dug a new door");
    }

    #milestones(colony) {
        const next = MILESTONES[colony.passed];
        if (next === undefined || colony.size < next) return;
        colony.passed++;
        this.news(this.rivals ? `${colony.name}: ${next} ants` : `${next} ants now`);
    }

    #scuffle(a, b) {
        const x = (a.x + b.x) / 2;
        const y = (a.y + b.y) / 2;
        this.effects.add("puff", x, y, this.random() * TAU, 0.5);
        for (const ant of [a, b]) {
            ant.calm = 1.5;
            ant.angle = Math.atan2(ant.y - y, ant.x - x) + (this.random() - 0.5);
            this.spill(ant);
        }
    }

    draw(ctx) {
        const S = this.S;
        ctx.drawImage(this.#base.canvas, 0, 0, this.width, this.height);
        if (this.showTrails) for (const colony of this.colonies) colony.trails.draw(ctx);
        this.water.draw(ctx);
        for (const colony of this.colonies) for (const door of colony.doors) drawDoor(ctx, door, colony, S);
        for (const food of this.foods) if (!food.team) drawFood(ctx, food, S);
        for (const food of this.foods) if (food.team) drawFood(ctx, food, S);
        this.raid?.draw(ctx);
        this.fallen.draw(ctx, S);
        this.visitors.draw(ctx, false);
        drawAntsFromAbove(ctx, this.raid ? [...this.colonies, this.raid.party] : this.colonies, S);
        this.flight.draw(ctx);
        this.visitors.draw(ctx, true);
        this.effects.draw(ctx, S);
        this.weather.draw(ctx, this.width, this.height);
    }

    counts() {
        return this.colonies.map((colony) => colony.size);
    }
}
