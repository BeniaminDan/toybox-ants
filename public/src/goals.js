// Things to try, one after another, each teaching something new about the colony.
// `done` reads the yard's running totals.
export const GOALS = [
    { text: "Drop some food", done: (s) => s.dropped >= 1 },
    { text: "Bring 25 bits home", done: (s) => s.home >= 25 },
    { text: "Feed them honey", done: (s) => s.sips >= 5 },
    { text: "Get a cookie home", done: (s) => s.cookies >= 1 },
    { text: "Grow to 80 ants", done: (s) => s.ants >= 80 },
    { text: "Fight off a raid", done: (s) => s.raids >= 1 },
    { text: "Raise 15 soldiers", done: (s) => s.soldiers >= 15 },
    { text: "Flick 10 raiders away", done: (s) => s.flicked >= 10 },
    { text: "See a wedding flight", done: (s) => s.flights >= 1 },
    { text: "Catch a creature", done: (s) => s.caught >= 1 },
    { text: "Watch them tidy up 5 fallen", done: (s) => s.tidied >= 5 },
    { text: "Grow to 200 ants", done: (s) => s.ants >= 200 },
];

// Keeps track of which goal is next. `start` is how many were done before (saved between visits).
export class Goals {
    constructor(start = 0) {
        this.index = Number.isInteger(start) ? Math.max(0, Math.min(GOALS.length, start)) : 0;
    }

    get current() {
        return GOALS[this.index] ?? null;
    }

    get finished() {
        return this.index >= GOALS.length;
    }

    // Moves past the current goal if it's done; returns the goal just finished, or null.
    check(stats) {
        const goal = this.current;
        if (!goal || !goal.done(stats)) return null;
        this.index++;
        return goal;
    }

    label() {
        return this.finished ? "Every goal done" : `${this.index + 1}/${GOALS.length} · ${this.current.text}`;
    }
}
