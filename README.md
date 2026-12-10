<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="">

# Ants

A calm ant colony seen from above. Drop a little food and watch them find it, dig, hunt and swarm after rain.

[![Play it now](https://img.shields.io/badge/Play_it_now-ants.beniamindan.com-c8904e?style=for-the-badge&labelColor=2b2320)](https://ants.beniamindan.com)
[![More toys](https://img.shields.io/badge/More_toys-Playground-f4efe6?style=for-the-badge&labelColor=2b2320)](https://beniamindan.com/playground)

<a href="https://ants.beniamindan.com"><img src=".github/demo.webp" width="800" alt="Black ants streaming between their nest and some crumbs, carrying bits home along a faint trail"></a>

</div>

## How to play

- **Tap the ground** to drop food. Pick which kind with the food button: crumbs, sugar, a berry, honey, a leaf or a cookie that needs a team to drag it. Your food runs out and comes back slowly, so the ants find most of theirs by themselves.
- **Watch.** Ants lay a smell on the way home that others follow, tell the ants they meet where the food is, and dig soil out round the nest.
- Grass comes up here and there. Once it has grown tall the ants cut it down and carry the blades home, and it grows back, faster after rain.
- Beetles, spiders and ladybirds wander in. The ants gang up on them and drag them home. **Tap one** to shoo it away.
- Now and then **red ants raid** the nest. Your soldiers fight them off, or **tap a raider** to flick it away. The fallen are carried to a rubbish heap.
- **Rain** sends everyone home and leaves small puddles. After rain, a big colony sends its winged young queens up into the air.
- **Colony** sets who hatches next, or starts two rival colonies. In **Settings**, bare soil is a dry path where food is scarce, and at the picnic something keeps falling off the blanket. Work through the goals at the bottom.

## How it works

Each colony keeps two smells on a grid of small cells: one leading to food and one leading home. An ant sniffs left, ahead and right and turns towards the stronger smell, and the smells slowly fade, so trails to food that's gone disappear by themselves. The ground, the soil they dig out and the rubbish heap are painted once into a picture, and all the ants are drawn in a few big batches each frame, which keeps it smooth on phones with hundreds of ants.

## Run it on your computer

You need [Node.js](https://nodejs.org). There's no build step. `npm install` only copies the shared toolbar into `public/`.

```sh
npm install
npm start   # serves public/ at http://localhost:3000
npm test
```

## License

[MIT](LICENSE). Feel free to fork it.
