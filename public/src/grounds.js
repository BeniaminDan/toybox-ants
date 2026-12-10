// What makes each ground its own, besides its look: how much grass comes up and how fast it
// grows back (seconds a bit), how much food turns up by itself, and who comes to visit.
const GROUNDS = {
    // A dry path: food is scarce and far from the nest, and only a few sprouts come up.
    soil: { sprouts: 4, regrow: 20, wild: 3, ladybirds: 0.55 },
    // A lawn with a picnic: food keeps falling off the blanket, and ladybirds like the grass.
    picnic: { sprouts: 6, regrow: 16, wild: 1, ladybirds: 0.8 },
};

export const traitsOf = (look) => GROUNDS[look] ?? GROUNDS.soil;
