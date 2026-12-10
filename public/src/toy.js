import { clamp } from "./maths.js";
import { Pointer } from "./pointer.js";
import { Yard } from "./yard.js";
import { Goals } from "./goals.js";
import { makeBar } from "./toy-bar.js";
import { Pouch } from "./pouch.js";
import { FOOD_NAMES } from "./foods.js";
import { View } from "./view.js";
import { Ask } from "./ask.js";

const MOVE = 8; // px a finger moves before a tap becomes a drag
const GOALS_KEY = "ants:goals";
const SETTLE = 700; // ms after the last resize before asking about a new yard
const CROPPED = 0.6; // less of the yard than this in view, and a new one is offered
const NEW_YARD = [
    "Lay out a new yard for this screen?",
    "Part of the yard is out of view now. A new one fills the screen, but the colony starts again.",
];

// What to ask before a change that lays out a new yard.
const START_OVER = {
    colonies: {
        one: ["Start over with one colony?", "Your ants start again from the beginning, on their own."],
        two: ["Start over with two rival colonies?", "Black and red ants share the ground and race for the food."],
    },
    look: {
        soil: ["Move to bare soil?", "Your colony starts again from the beginning on a dry path."],
        picnic: ["Move to the picnic?", "Your colony starts again from the beginning on the lawn."],
    },
};

// The whole toy: the yard, the toolbar, the goals, and fingers on the screen.
export class AntsToy {
    #presses = new Map();
    #laidOut = {}; // the colonies and ground the yard was laid out with
    #settle = 0;
    #keep = false; // asked to keep this yard after the screen changed

    constructor(host, canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.width = 0;
        this.height = 0;
        this.world = null;
        this.goals = new Goals(readSaved());
        this.pouch = new Pouch();
        this.ask = new Ask(host);
        this.bar = makeBar(this, host);
        new Pointer(canvas, {
            press: (p) => this.#press(p),
            drag: (p) => this.#drag(p),
            release: (p, cancelled) => this.#release(p, cancelled),
        });
    }

    get S() {
        return clamp(Math.min(this.width, this.height) / 620, 0.8, 1.4);
    }

    // The yard keeps going when the screen changes: it's fitted to the new size, and only if much
    // of it ends up out of view is a new one offered.
    resize(width, height) {
        if (width === this.width && height === this.height && this.world) return;
        this.width = width;
        this.height = height;
        if (!this.world) return this.restart();
        this.view.fit(width, height);
        clearTimeout(this.#settle);
        this.#settle = setTimeout(() => this.#offerNewYard(), SETTLE);
    }

    #offerNewYard() {
        const { seen, scale } = this.view;
        const cramped = seen < CROPPED || scale < 0.6 || scale > 1.7;
        if (!cramped && this.ask.asking === NEW_YARD[0]) this.ask.close();
        if (!cramped || this.#keep || this.ask.asking) return;
        this.ask.show(...NEW_YARD, {
            yesLabel: "Start over",
            noLabel: "Keep this one",
            yes: () => this.restart(),
            no: () => (this.#keep = true),
        });
    }

    // Changing the colonies or the ground lays out a new yard, so it asks first. Until then the
    // bar keeps showing what the yard has now.
    change(id, value) {
        const now = this.#laidOut[id];
        if (value === now || !START_OVER[id][value]) return;
        this.bar.set(id, now);
        const [question, detail] = START_OVER[id][value];
        this.ask.show(question, detail, {
            yesLabel: "Start over",
            noLabel: "Keep watching",
            yes: () => {
                this.#laidOut[id] = value;
                this.bar.set(id, value);
                this.restart();
            },
        });
    }

    askToClear() {
        this.ask.show("Clear the ground?", "Food, puddles, trails and dug-out soil all go. The ants stay.", {
            yesLabel: "Clear it",
            noLabel: "Keep it",
            yes: () => this.world.clear(),
        });
    }

    // A fresh yard for the chosen colonies and ground, the size of the screen.
    restart() {
        const bar = this.bar;
        this.#laidOut = { colonies: bar.get("colonies"), look: bar.get("look") };
        this.#keep = false;
        this.ask.close();
        const S = this.S;
        this.view = new View(this.width, this.height);
        this.world = new Yard({
            width: this.width,
            height: this.height,
            S,
            look: bar.get("look"),
            rivals: bar.get("colonies") === "two",
            random: Math.random,
            news: (text) => bar.toast(text),
            shown: (x, y) => this.view.clear(x, y, S),
        });
        this.world.showTrails = bar.get("trails") !== false;
        this.world.setRaise(bar.get("raise"));
        this.#presses.clear();
    }

    frame(seconds) {
        this.world.update(seconds);
        this.pouch.update(seconds);
        this.ctx.save();
        this.view.apply(this.ctx);
        this.world.draw(this.ctx);
        this.ctx.restore();
        this.#report();
    }

    // A tap on a raider or a creature shoos it; anywhere else drops food.
    #press(p) {
        p = { ...p, ...this.view.toYard(p.x, p.y) };
        const press = { ...p, startX: p.x, startY: p.y, dragged: false };
        this.#presses.set(p.id, press);
        press.done = this.world.poke(p.x, p.y);
    }

    #drag(p) {
        const press = this.#presses.get(p.id);
        if (!press || press.done) return;
        ({ x: press.x, y: press.y } = this.view.toYard(p.x, p.y));
        const moved = Math.hypot(press.x - press.startX, press.y - press.startY) * this.view.scale;
        if (!press.dragged && moved > MOVE) press.dragged = true;
    }

    #release(p, cancelled) {
        const press = this.#presses.get(p.id);
        this.#presses.delete(p.id);
        if (!press || cancelled || press.done || press.dragged) return;
        this.#dropFood(press.x, press.y);
    }

    #dropFood(x, y) {
        const kind = this.bar.get("food");
        // An old saved or linked choice may name a food that's gone.
        if (this.pouch.take()) this.world.drop(FOOD_NAMES.includes(kind) ? kind : FOOD_NAMES[0], x, y);
        else this.bar.toast(`Out of food for now. More in ${this.pouch.nextIn} s`);
    }

    // Keeps the bar's counts up to date and moves the goals along.
    #report() {
        const counts = this.world.counts();
        const ants = counts.length > 1 ? `${counts[0]} black · ${counts[1]} red` : `${counts[0]} ants`;
        if (ants !== this.shownAnts) this.bar.set("ants", (this.shownAnts = ants));
        const done = this.world.rivals ? null : this.goals.check(this.world.stats);
        if (done) {
            this.bar.toast(this.goals.finished ? "Every goal done. Well played!" : `Done: ${done.text}`);
            save(this.goals.index);
        }
        const [black, red] = this.world.colonies;
        const goal = this.world.rivals ? `Food home ${black.stored} : ${red?.stored}` : this.goals.label();
        if (goal !== this.shownGoal) this.bar.set("goal", (this.shownGoal = goal));
    }
}

function readSaved() {
    try {
        return Number(localStorage.getItem(GOALS_KEY)) || 0;
    } catch {
        return 0;
    }
}

function save(index) {
    try {
        localStorage.setItem(GOALS_KEY, String(index));
    } catch {
        // Fine: the goals just start over next time.
    }
}
