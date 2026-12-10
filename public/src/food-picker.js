import { FOODS, FOOD_NAMES } from "./foods.js";
import { pictureOf } from "./pictures.js";

const STYLESHEET = new URL("../controls.css", import.meta.url);

function make(tag, className, attributes = {}) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
}

// Which food a tap drops. In the bar it's a pill with the chosen food and how many handfuls are
// left (`item.pouch`), which opens all of them with pictures and a word on each; in the phone
// sheet, the grid itself.
export function foodPicker(item, api) {
    const wrap = make("div", "food-picker");
    wrap.append(make("link", "", { rel: "stylesheet", href: STYLESHEET }));
    const left = make("p", "food-left");
    const grid = make("div", "food-grid", { role: "group", "aria-label": "Food" });
    const cells = new Map();
    for (const kind of FOOD_NAMES) {
        const { label, note } = FOODS[kind];
        const cell = make("button", "food-cell", { type: "button", title: note });
        const name = make("b");
        name.textContent = label;
        const words = make("span");
        words.textContent = note;
        cell.append(pictureOf(kind, 36), name, words);
        cell.addEventListener("click", () => {
            api.set(kind);
            api.tick();
            api.closePopovers();
        });
        cells.set(kind, cell);
        grid.append(cell);
    }

    let pill = null;
    if (api.where === "bar") {
        pill = make("button", "pill food-pill", { type: "button", "aria-haspopup": "true", "aria-expanded": "false" });
        const panel = make("div", "popover panel food-panel", { role: "dialog", "aria-label": "Which food" });
        panel.append(left, grid);
        api.addPopover(panel);
        pill.addEventListener("click", () => api.togglePopover(pill, panel));
        wrap.append(pill);
    } else {
        wrap.append(left, grid);
    }

    // How much food is left to give, on the pill and over the grid.
    const count = make("span", "food-count");
    api.onCleanup(
        item.pouch.listen((n) => {
            count.textContent = String(n);
            count.classList.toggle("empty", n === 0);
            left.textContent = n ? `${n} of ${item.pouch.most} handfuls left` : "Out of food for now: more comes soon";
        }),
    );

    return {
        el: wrap,
        show(value) {
            const kind = FOODS[value] && !FOODS[value].hidden ? value : FOOD_NAMES[0];
            for (const [id, cell] of cells) cell.setAttribute("aria-pressed", String(id === kind));
            if (!pill) return;
            const name = make("span");
            name.textContent = FOODS[kind].label;
            pill.replaceChildren(pictureOf(kind, 22), name, count, make("span", "food-arrow"));
            pill.setAttribute("aria-label", `Which food: ${FOODS[kind].label}`);
        },
    };
}
