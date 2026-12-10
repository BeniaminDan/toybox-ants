import { test } from "node:test";
import assert from "node:assert/strict";
import { GOALS, Goals } from "../public/src/goals.js";

test("a broken saved count starts the goals over or at the end", () => {
    assert.equal(new Goals("nonsense").index, 0);
    assert.equal(new Goals(-4).index, 0);
    assert.equal(new Goals(2.5).index, 0);
    assert.equal(new Goals(999).index, GOALS.length);
    assert.equal(new Goals(999).label(), "Every goal done");
});

test("goals are done one at a time, in order", () => {
    const goals = new Goals();
    assert.equal(goals.check({ dropped: 0 }), null);
    assert.equal(goals.check({ dropped: 1, home: 99 }).text, "Drop some food");
    assert.equal(goals.check({ dropped: 1, home: 99 }).text, "Bring 25 bits home");
    assert.match(goals.label(), /^3\/\d+ · /);
});

test("every goal can be reached with big enough numbers", () => {
    const stats = new Proxy({}, { get: () => 1000 });
    for (const goal of GOALS) assert.ok(goal.done(stats), goal.text);
});
