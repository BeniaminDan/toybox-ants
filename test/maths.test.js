import { test } from "node:test";
import assert from "node:assert/strict";
import { turnTo, TAU, between } from "../public/src/maths.js";

test("the shortest turn goes the short way round", () => {
    assert.ok(Math.abs(turnTo(0.1, TAU - 0.1) + 0.2) < 1e-9);
    assert.ok(Math.abs(turnTo(TAU - 0.1, 0.1) - 0.2) < 1e-9);
    assert.ok(Math.abs(turnTo(0, 1) - 1) < 1e-9);
    for (let a = -10; a < 10; a += 0.37) assert.ok(Math.abs(turnTo(a, a + 5)) <= Math.PI);
});

test("a random number in a range stays in it", () => {
    assert.equal(
        between([2, 6], () => 0),
        2,
    );
    assert.equal(
        between([2, 6], () => 0.5),
        4,
    );
    for (let i = 0; i < 100; i++) {
        const n = between([1.6, 3.2], Math.random);
        assert.ok(n >= 1.6 && n < 3.2);
    }
});
