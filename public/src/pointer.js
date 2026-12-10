// Turns pointer events on the canvas into press, drag and release, each with a place in
// canvas pixels and the pointer's id, so several fingers can each drop food.
export class Pointer {
    constructor(canvas, { press, drag, release }) {
        const down = new Set();
        const place = (event) => {
            const box = canvas.getBoundingClientRect();
            return { x: event.clientX - box.left, y: event.clientY - box.top, id: event.pointerId };
        };

        canvas.addEventListener("pointerdown", (event) => {
            down.add(event.pointerId);
            press(place(event));
            try {
                canvas.setPointerCapture(event.pointerId);
            } catch {
                // Fine without: the pointer just stops being tracked outside the canvas.
            }
        });
        canvas.addEventListener("pointermove", (event) => {
            if (down.has(event.pointerId)) drag(place(event));
        });
        const end = (cancelled) => (event) => {
            if (!down.delete(event.pointerId)) return;
            release(place(event), cancelled);
        };
        canvas.addEventListener("pointerup", end(false));
        canvas.addEventListener("pointercancel", end(true));
    }
}
