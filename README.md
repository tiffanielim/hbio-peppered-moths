# Building Peppered Moth Hunt

A web app where you play a bird hunting peppered moths on a tree trunk. The moths you don't eat have babies, so the population drifts toward the color of the bark. Starting the factories darkens the bark, and the population shifts the other way.

Every moth and the bark get a shade from **0 (darkest)** to **100 (lightest)**. Clean bark is **85** and sooty bark is **15**. A moth with the bark's shade is almost invisible.

## Play it

**Live site:** https://tiffanielim.github.io/hbio-peppered-moths/

It works on a phone or a computer. Tap the moths you can spot, press **Next generation**, and try **Start the factories** after a few rounds.

## Run it on your computer

1. Download this repository (green **Code** button → **Download ZIP**) and unzip it.
2. Double-click `index.html`.

## The code

| File | What it does |
|---|---|
| `index.html` | Provides the landscape, the tree, the buttons, the color scale, and the About panel. |
| `style.css` | Provides the styling, such as the factory smoke. |
| `game.js` | Provides functionality so that the bark/moths are drawn, you're able to "eat" the moths, and make the next generation. |

## Where each biology idea lives in the code

### Variation: moths differ

Each moth has a shade. This function determines the shades of the moths. The moths that match the bark have the same shades, so it's able to blend in. Other moths, with different shades, stand out. Just like how different colored moths are more or less visible in real life!

```js
function shadeToColor(s) {
  return `hsl(30, 12%, ${10 + s * 0.8}%)`;
}
```

### Selection and removal: the bird eats what it sees

Clicking a moth removes it. The player is the bird, and like the bird, your eyes decide which moths stand out. The bird gets full at 8 moths, so there are always survivors for future generations.

```js
group.addEventListener("click", function () {
  if (!moth.alive || eaten >= QUOTA || busy) return;
  moth.alive = false;
  eaten++;
```

### Inheritance and mutation: babies look like their parent

Each baby moth copies a random survivor's shade, with a small random change, and sometimes a bigger one. Eaten moths leave no babies.

```js
const parent = survivors[Math.floor(Math.random() * survivors.length)];
let shade = parent.shade + random(-MUTATION, MUTATION);
if (Math.random() < BIG_MUTATION_CHANCE) {
  shade += random(-BIG_MUTATION, BIG_MUTATION);
}
```

### Fitness: depends on the bark

No moth is better in general. How likely a moth is to be eaten depends on how far its shade is from the bark.

```js
const weights = alive.map((moth) => (moth.shade - barkShade) ** 2 + 1);
```

## How I built it, step by step

1. **Scene and start screen.** A tree trunk with 120 wavy bark stripes and a landscape with a factory.
   *Why:* the factory is in the picture from the beginning, because the story is about what happens when it starts burning coal.

2. **Bark color switch.** One function recolors the trunk and every stripe from the bark's shade.
   *Why:* each stripe keeps the same offset from the bark, so it's the same tree whether clean or sooty.

3. **Moths and the first population.** 20 moths in mostly light shades (55 to 100).
   *Why:* the starting population fits the clean bark, as it did before industrial pollution. Lighter shades of moth were the ones most fitted for survival.

4. **Eating and the next generation.** Clicking eats a moth. After 8, the round waits for a **Next generation** button, and babies appear near their parent.
   *Why:* at first the population changed automatically, and it felt random. Waiting for a button and placing babies near parents makes inheritance visible.

5. **Better camouflage.** Denser bark stripes, so moths close to the bark color are hard to find.
   *Why:* moths stood out too easily. I also tested speckled moths, but the dots made them easier to see, so I removed them.

6. **Average moth color scale.** A dark-to-light bar with a small moth at the population's average color and a tag at the bark's shade.
   *Why:* I first built a bar chart, but it was hard to read. The new color scale makes it more obvious.

7. **Factories and clean air.** "Start the factories" fades the bark dark over one second, turns the sky hazy and makes the chimneys smoke. "Clean up the air" reverses it.
   *Why:* the change in the environment should be something you see happen, with a cause. Aka what happened in history with the 1956 Clean Air Act!
