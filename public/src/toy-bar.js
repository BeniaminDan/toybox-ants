import { createToybar, registerControl } from "../vendor/toybar/index.js";
import { foodPicker } from "./food-picker.js";
import { menuHeading } from "./menu-heading.js";

registerControl("food", foodPicker);
registerControl("heading", menuHeading);

const HELP = [
    "Tap the ground to drop food. Pick which kind with the food button; it runs out and comes back slowly.",
    "Ants find food by themselves too: seeds, berries and leaves turn up away from the nest. They leave a smell on the way home, and tell the ants they meet where it is.",
    "Grass comes up here and there. Once it has grown tall the ants cut it down and carry the blades home, and it grows back, faster after rain.",
    "Each ground is its own: food is scarce on bare soil, while at the picnic something keeps falling off the blanket.",
    "Red ants raid the nest to steal food. Your soldiers fight them; tap a raider to flick it away. Raise more soldiers in Colony.",
    "Beetles, spiders and ladybirds come by. The ants gang up on them, and once one is beaten they drag it home as food. Soldiers take on a spider first.",
    "Rain sends everyone home and leaves small puddles. After rain, a big colony sends its winged young queens up into the air.",
    "Ants dig soil out of the nest and pile it round the door, and carry the fallen away to a rubbish heap.",
    "Food brought home hatches new ants. Work through the goals one by one.",
];

const items = (toy) => [
    {
        type: "food",
        id: "food",
        label: "Which food",
        value: "crumbs",
        pouch: toy.pouch,
    },
    {
        type: "menu",
        label: "Colony",
        items: [
            { type: "heading", label: "Who hatches" },
            {
                type: "choice",
                id: "raise",
                value: "mix",
                options: [
                    { value: "mix", label: "A mix" },
                    { value: "workers", label: "Workers" },
                    { value: "soldiers", label: "Soldiers" },
                    { value: "scouts", label: "Scouts" },
                ],
            },
            { type: "heading", label: "How many colonies" },
            {
                type: "choice",
                id: "colonies",
                value: "one",
                options: [
                    { value: "one", label: "One" },
                    { value: "two", label: "Two rivals" },
                ],
            },
        ],
    },
    { type: "action", id: "rain", label: "Rain" },
    { type: "sep" },
    { type: "readout", id: "goal", value: "", variant: "tag", remember: false },
    { type: "readout", id: "ants", value: "", variant: "tag", remember: false },
    {
        type: "menu",
        label: "Settings",
        items: [
            { type: "heading", label: "Ground" },
            {
                type: "choice",
                id: "look",
                value: "soil",
                options: [
                    { value: "soil", label: "Soil" },
                    { value: "picnic", label: "Picnic" },
                ],
            },
            { type: "heading", label: "Trails" },
            { type: "toggle", id: "trails", label: "Show trails", value: true },
            { type: "action", id: "clear", label: "Clear the ground" },
        ],
    },
];

// The toolbar and what each control does.
export function makeBar(toy, host) {
    const bar = createToybar(host, {
        name: "Ants",
        hint: "Tap to drop **food**",
        help: HELP,
        url: "https://ants.beniamindan.com/",
        backdrop: toy.canvas,
        remember: true,
        readAddress: true,
        system: ["home", "help", "fullscreen", "share"],
        items: items(toy),
    });
    bar.on("colonies", (value) => toy.change("colonies", value));
    bar.on("look", (value) => toy.change("look", value));
    bar.on("trails", (on) => (toy.world.showTrails = on));
    bar.on("raise", (raise) => toy.world.setRaise(raise));
    bar.on("rain", () => toy.world.startRain());
    bar.on("clear", () => toy.askToClear());

    // Long choices wrap in the phone sheet once the font is in (see controls.css).
    document.fonts.ready.then(() => document.documentElement.classList.add("font-ready"));
    return bar;
}
