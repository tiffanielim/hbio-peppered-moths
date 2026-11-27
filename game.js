// Constants
const SVG_NS = "http://www.w3.org/2000/svg";
const TRUNK_LEFT = 100;
const TRUNK_RIGHT = 300;
const TRUNK_BOTTOM = 470;
const LIGHT_BARK = 85;
const DARK_BARK = 15;
const STROKE_COUNT = 60;
const STROKE_OFFSET = 14; // how much lighter or darker than the bark a stroke can be

// Game state
let barkShade = LIGHT_BARK;
let generation = 1;
let eaten = 0;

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
