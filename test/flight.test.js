import { test } from "node:test";
import assert from "node:assert/strict";
import { Flight, FLIGHT_FROM } from "../public/src/flight.js";
import { seeded } from "../public/src/random.js";

const colony = (size) => ({ size, colour: ["#000", "#111"], doors: [{ x: 200, y: 200, r: 7 }] });

test("winged ants come out, rise and are gone a little later", () => {
    const flight = new Flight(1, seeded(7).next);
    flight.start(colony(FLIGHT_FROM));
    let most = 0;
    for (let t = 0; t < 60; t += 0.1) {
        flight.update(0.1, 400, 400);
        most = Math.max(most, flight.list.length);
    }
    assert.ok(most >= 10);
    assert.equal(flight.list.length, 0);
});

test("a bigger colony sends more", () => {
    const count = (size) => {
        const flight = new Flight(1, seeded(8).next);
        flight.start(colony(size));
        const seen = new Set();
        for (let t = 0; t < 10; t += 0.05) {
            flight.update(0.05, 4000, 4000);
            for (const one of flight.list) seen.add(one);
        }
        return seen.size;
    };
    assert.ok(count(300) > count(FLIGHT_FROM));
});
