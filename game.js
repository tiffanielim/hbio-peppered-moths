// Constants
const SVG_NS = "http://www.w3.org/2000/svg";
const TRUNK_LEFT = 100;
const TRUNK_RIGHT = 300;
const TRUNK_BOTTOM = 470;
const LIGHT_BARK = 85;
const DARK_BARK = 15;
const STROKE_COUNT = 60;
const STROKE_OFFSET = 14; // how much lighter or darker than the bark a stroke can be
const MOTH_RADIUS = 16; // half the moth's width; also the tap area
const MOTH_SPACING = 34; // closest two moth centers can be, so they never overlap
const MOTH_TOP = 70; // moths stay between these heights so they're visible after the zoom
const MOTH_BOTTOM = 430;
const N = 30; // moths per generation
const START_MIN_SHADE = 55;
const START_MAX_SHADE = 100;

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
function recolorBark() {
  trunk.setAttribute("fill", shadeToColor(barkShade));
  for (const stroke of barkStrokes) {
    stroke.element.setAttribute("stroke", shadeToColor(barkShade + stroke.offset));
  }
}

// Makes a moth with this shade at a random spot on the trunk
// that isn't too close to any other moth.
function makeMoth(shade) {
  let x, y;
  for (let tries = 0; tries < 1000; tries++) {
    x = random(TRUNK_LEFT + MOTH_RADIUS, TRUNK_RIGHT - MOTH_RADIUS);
    y = random(MOTH_TOP, MOTH_BOTTOM);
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
  document.getElementById("moths").appendChild(group);
  return group;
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

// Starting population: mostly light moths
for (let i = 0; i < N; i++) {
  moths.push(makeMoth(random(START_MIN_SHADE, START_MAX_SHADE)));
}
for (const moth of moths) {
  drawMoth(moth);
}

// Show the counters
document.getElementById("generation").textContent = generation;
document.getElementById("eaten").textContent = eaten;

// Start button: style.css does the zoom
document.getElementById("start").addEventListener("click", function () {
  document.body.classList.add("playing");
});

// Switch bark button: flips between light and dark bark
document.getElementById("switch-bark").addEventListener("click", function () {
  barkShade = barkShade === LIGHT_BARK ? DARK_BARK : LIGHT_BARK;
  recolorBark();
});
