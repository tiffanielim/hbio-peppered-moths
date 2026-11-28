// Constants
const SVG_NS = "http://www.w3.org/2000/svg";
const TRUNK_LEFT = 100;
const TRUNK_RIGHT = 300;
const TRUNK_BOTTOM = 470;
const LIGHT_BARK = 85;
const DARK_BARK = 15;
const STROKE_COUNT = 120;
const STROKE_OFFSET = 14; // how much lighter or darker than the bark a stroke can be
const MOTH_RADIUS = 16; // half the moth's width; also the tap area
const MOTH_SPACING = 34; // closest two moth centers can be, so they never overlap
const MOTH_TOP = 70; // moths stay between these heights so they're visible after the zoom
const MOTH_BOTTOM = 430;
const N = 30; // moths per generation
const START_MIN_SHADE = 55;
const START_MAX_SHADE = 100;
const QUOTA = 8; // moths the bird eats each round
const MUTATION = 8; // each baby's shade is its parent's, plus or minus up to this
const BIG_MUTATION_CHANCE = 0.08; // chance of a bigger random change...
const BIG_MUTATION = 30; // ...of plus or minus up to this
const BABY_DISTANCE = 50; // babies land within this distance of their parent, if there's room

// Game state
let barkShade = LIGHT_BARK;
let generation = 1;
let eaten = 0;
let moths = [];

// Turns a shade (0 = darkest, 100 = lightest) into a color.
// Used for both the bark and the moths.
function shadeToColor(s) {
  return `hsl(30, 12%, ${10 + s * 0.8}%)`;
}

function random(min, max) {
  return min + Math.random() * (max - min);
}

// Colors the trunk and its strokes to match barkShade.
// Each stroke keeps its own offset, so the texture stays the same.
// Uses style (not attributes) so the 1s fade in style.css applies.
function recolorBark() {
  trunk.style.fill = shadeToColor(barkShade);
  for (const stroke of barkStrokes) {
    stroke.element.style.stroke = shadeToColor(barkShade + stroke.offset);
  }
}

// Makes a moth with this shade at a spot on the trunk that isn't too close
// to any other moth. If it has a parent, it tries to land near the parent first.
function makeMoth(shade, parent) {
  let x, y;
  for (let tries = 0; tries < 1000; tries++) {
    if (parent && tries < 200) {
      x = parent.x + random(-BABY_DISTANCE, BABY_DISTANCE);
      y = parent.y + random(-BABY_DISTANCE, BABY_DISTANCE);
      x = Math.min(TRUNK_RIGHT - MOTH_RADIUS, Math.max(TRUNK_LEFT + MOTH_RADIUS, x)); // stay on the trunk
      y = Math.min(MOTH_BOTTOM, Math.max(MOTH_TOP, y));
    } else {
      x = random(TRUNK_LEFT + MOTH_RADIUS, TRUNK_RIGHT - MOTH_RADIUS);
      y = random(MOTH_TOP, MOTH_BOTTOM);
    }
    const tooClose = moths.some((other) => Math.hypot(other.x - x, other.y - y) < MOTH_SPACING);
    if (!tooClose) break;
  }
  return { shade: shade, x: x, y: y, rot: random(0, 360), alive: true };
}

// Draws one moth: two wings and a body, all the same color, no outline.
// An invisible circle around it makes it easier to tap.
function drawMoth(moth) {
  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("transform", `translate(${moth.x} ${moth.y}) rotate(${moth.rot})`);
  group.setAttribute("fill", shadeToColor(moth.shade));
  group.innerHTML = `
    <circle r="${MOTH_RADIUS}" fill="transparent" />
    <ellipse cx="-8" cy="1" rx="8" ry="6" transform="rotate(-20 -8 1)" />
    <ellipse cx="8" cy="1" rx="8" ry="6" transform="rotate(20 8 1)" />
    <ellipse cx="0" cy="0" rx="2" ry="8" />
  `;

  // Clicking a moth eats it
  group.addEventListener("click", function () {
    if (!moth.alive || eaten >= QUOTA) return;
    moth.alive = false;
    group.classList.add("eaten");
    eaten++;
    document.getElementById("eaten").textContent = `${eaten} / ${QUOTA}`;
    if (eaten === QUOTA) {
      document.getElementById("end-round").textContent = "Next generation";
    }
    drawShadeBar();
  });

  document.getElementById("moths").appendChild(group);
  return group;
}

// Builds the next generation: each baby copies a random survivor's shade,
// with a small random change (mutation), and lands near that survivor.
function nextGeneration() {
  const survivors = moths.filter((moth) => moth.alive);
  moths = [];
  for (let i = 0; i < N; i++) {
    const parent = survivors[Math.floor(Math.random() * survivors.length)];
    let shade = parent.shade + random(-MUTATION, MUTATION);
    if (Math.random() < BIG_MUTATION_CHANCE) {
      shade += random(-BIG_MUTATION, BIG_MUTATION);
    }
    shade = Math.min(100, Math.max(0, shade));
    moths.push(makeMoth(shade, parent));
  }
}

// Draws the current generation, updates the counters and logs the average shade
function showGeneration() {
  document.getElementById("moths").innerHTML = "";
  for (const moth of moths) {
    drawMoth(moth);
  }
  document.getElementById("generation").textContent = generation;
  document.getElementById("eaten").textContent = `${eaten} / ${QUOTA}`;
  drawShadeBar();

  const average = moths.reduce((sum, moth) => sum + moth.shade, 0) / moths.length;
  console.log(`Generation ${generation}: average shade ${average.toFixed(1)}`);
}

// Updates the color scale: moves the little moth to the living moths'
// average shade and colors it, and moves the bark tag to the bark's shade.
// The scale runs from x = 10 (shade 0) to x = 290 (shade 100).
function drawShadeBar() {
  const alive = moths.filter((moth) => moth.alive);
  const average = alive.reduce((sum, moth) => sum + moth.shade, 0) / alive.length;

  document.getElementById("average-marker").style.transform = `translateX(${10 + average * 2.8}px)`;
  document.getElementById("average-moth").setAttribute("fill", shadeToColor(average));
  document.getElementById("bark-marker").style.transform = `translateX(${10 + barkShade * 2.8}px)`;
  document.getElementById("alive-count").textContent = alive.length;
}

function endRound() {
  nextGeneration();
  generation++;
  eaten = 0;
  showGeneration();
  document.getElementById("end-round").textContent = "I can't find any more";
}

// Draw the trunk: straight sides, with roots that spread out at the bottom
const tree = document.getElementById("tree");
const trunk = document.createElementNS(SVG_NS, "path");
trunk.setAttribute("d", `M${TRUNK_LEFT} 0 H${TRUNK_RIGHT} V420 Q305 455 335 ${TRUNK_BOTTOM} H65 Q95 455 ${TRUNK_LEFT} 420 Z`);
tree.appendChild(trunk);

// Draw the bark texture: wavy vertical strokes
const barkStrokes = []; // each is { element, offset }
for (let i = 0; i < STROKE_COUNT; i++) {
  const x = TRUNK_LEFT + 5 + (i / STROKE_COUNT) * (TRUNK_RIGHT - TRUNK_LEFT - 10); // evenly spaced
  const wave = random(-4, 4);
  const step = random(30, 65); // height of one wave (each stroke has 4)
  const y = random(-100, TRUNK_BOTTOM - 4 * step);
  const offset = random(-STROKE_OFFSET, STROKE_OFFSET);

  const stroke = document.createElementNS(SVG_NS, "path");
  stroke.setAttribute("d", `M${x} ${y} q${wave} ${step / 2} 0 ${step} t0 ${step} t0 ${step} t0 ${step}`);
  stroke.setAttribute("fill", "none");
  stroke.setAttribute("stroke-width", random(1.5, 4));
  stroke.setAttribute("stroke-linecap", "round");
  tree.appendChild(stroke);

  barkStrokes.push({ element: stroke, offset: offset });
}
recolorBark();

// Color scale, from the darkest to the lightest moth
document.getElementById("darkest").setAttribute("stop-color", shadeToColor(0));
document.getElementById("lightest").setAttribute("stop-color", shadeToColor(100));

// Starting population: mostly light moths
for (let i = 0; i < N; i++) {
  moths.push(makeMoth(random(START_MIN_SHADE, START_MAX_SHADE)));
}
showGeneration();

// Start button: style.css does the zoom
document.getElementById("start").addEventListener("click", function () {
  document.body.classList.add("playing");
});

// Factory button: starting the factories darkens the bark with soot and fills
// the sky with smoke; cleaning up the air turns it light again.
document.getElementById("switch-bark").addEventListener("click", function () {
  barkShade = barkShade === LIGHT_BARK ? DARK_BARK : LIGHT_BARK;
  const smoky = barkShade === DARK_BARK;
  document.body.classList.toggle("smoky", smoky);
  this.textContent = smoky ? "Clean up the air" : "Start the factories";
  recolorBark();
  drawShadeBar();
});

// "I can't find any more" button ends the round early.
// Once the bird has eaten its quota, the same button says "Next generation".
document.getElementById("end-round").addEventListener("click", endRound);
