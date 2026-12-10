import { test } from "node:test";
import assert from "node:assert/strict";
import { View } from "../public/src/view.js";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);

test("a yard on the screen it was made for is drawn as it is", () => {
    const view = new View(800, 600);
    view.fit(800, 600);
    assert.equal(view.scale, 1);
    assert.equal(view.turned, false);
    assert.equal(view.seen, 1);
});

test("a turned phone turns the yard a quarter instead of shrinking it", () => {
    const view = new View(390, 844);
    view.fit(844, 390);
    assert.equal(view.turned, true);
    near(view.scale, 1);
    near(view.seen, 1);
});

test("a spot maps to the screen and back", () => {
    const view = new View(1280, 800);
    for (const [w, h] of [
        [1280, 800],
        [800, 1280],
        [1000, 700],
        [390, 844],
    ]) {
        view.fit(w, h);
        for (const [x, y] of [
            [0, 0],
            [100, 700],
            [1280, 400],
        ]) {
            const screen = view.toScreen(x, y);
            const back = view.toYard(screen.x, screen.y);
            near(back.x, x);
            near(back.y, y);
        }
    }
});

test("the yard always covers the screen, with the middle in the middle", () => {
    const view = new View(1280, 800);
    view.fit(1000, 900);
    const middle = view.toScreen(640, 400);
    near(middle.x, 500);
    near(middle.y, 450);
    const corner = view.toYard(0, 0);
    assert.ok(corner.x >= 0 && corner.y >= 0);
    assert.ok(view.seen < 1);
});
