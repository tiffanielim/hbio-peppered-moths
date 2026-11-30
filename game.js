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
// Tuned with autoBird() so that after "Start the factories" the average moth
// reaches the middle of the scale in about 5-8 rounds.
const N = 20; // moths per generation
const START_MIN_SHADE = 55;
const START_MAX_SHADE = 100;
const QUOTA = 8; // moths the bird eats each round
const MUTATION = 12; // each baby's shade is its parent's, plus or minus up to this
const BIG_MUTATION_CHANCE = 0.15; // chance of a bigger random change...
const BIG_MUTATION = 40; // ...of plus or minus up to this
const BABY_DISTANCE = 50; // babies land within this distance of their parent, if there's room
const STEP_DELAY = 1800; // ms to show the "babies" and "new generation" steps

// Game state
let barkShade = LIGHT_BARK;
let generation = 1;
let eaten = 0;
let moths = [];
let busy = false; // true while the next generation or a question is showing; no eating then
let prediction = null; // the player's guess before the bark changed: { choice, generation, average }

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
    if (!moth.alive || eaten >= QUOTA || busy) return;
    moth.alive = false;
    group.classList.add("eaten");
    eaten++;
    document.getElementById("eaten").textContent = `${eaten} / ${QUOTA}`;
    if (eaten === 1) {
      setStep(2, "You're catching the moths that stand out from the bark. " +
        "The bird is removing them, so they won't have babies (<b>natural selection</b>).");
    }
    if (eaten === QUOTA) {
      document.getElementById("end-round").textContent = "Next generation";
      setStep(2, "The bird is full! The moths you missed survive. " +
        "Press <b>Next generation</b> to see their babies.");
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

// Highlights one step of the cycle bar (1-4) and shows a caption under the tree
function setStep(step, caption) {
  document.querySelectorAll(".cycle li").forEach((li, i) => li.classList.toggle("active", i + 1 === step));
  document.getElementById("caption").innerHTML = caption;
}

// Locks or unlocks eating and the buttons
function setBusy(on) {
  busy = on;
  document.getElementById("end-round").disabled = on;
  document.getElementById("switch-bark").disabled = on;
}

// What the "Next generation" button does: shows the survivors having babies (step 3),
// then the new generation (step 4), then a sentence with this round's real numbers (step 1).
function playNextGeneration() {
  setBusy(true);

  // This round's numbers, before the moths are replaced
  const eatenMoths = moths.filter((moth) => !moth.alive);
  const darker = eatenMoths.filter((moth) => moth.shade < barkShade).length;
  const lighter = eatenMoths.length - darker;
  const oldAverage = moths.reduce((sum, moth) => sum + moth.shade, 0) / moths.length;

  document.querySelectorAll("#moths g:not(.eaten)").forEach((group) => group.classList.add("parent"));
  setStep(3, "The survivors have babies. Each baby looks like its parent (<b>inheritance</b>), " +
    "with tiny random differences (<b>mutation</b>).");

  setTimeout(function () {
    endRound();
    setStep(4, "A new generation, all children of the moths that survived.");
    document.getElementById("note").hidden = false;

    const newAverage = moths.reduce((sum, moth) => sum + moth.shade, 0) / moths.length;
    let result;
    if (eatenMoths.length === 0) {
      result = "You didn't eat any moths, so they all had babies.";
    } else {
      const moth = eatenMoths.length === 1 ? "moth" : "moths";
      result = `You ate ${eatenMoths.length} ${moth}: ${darker} darker than the bark and ${lighter} lighter.`;
    }
    if (newAverage > oldAverage + 2) result += " The new generation is <b>lighter</b> on average.";
    else if (newAverage < oldAverage - 2) result += " The new generation is <b>darker</b> on average.";
    else result += " The new generation is about the same shade on average.";

    // Three generations after the bark changed, compare with the player's prediction
    if (prediction && generation >= prediction.generation + 3) {
      const change = newAverage - prediction.average;
      const direction = change < -3 ? "darker" : change > 3 ? "lighter" : "about the same";
      const barkIsDark = barkShade === DARK_BARK;
      const guess = prediction.choice === "No difference"
        ? "<b>no difference</b> between light and dark moths"
        : `<b>${prediction.choice.toLowerCase()}</b> would survive best`;
      result = `You predicted ${guess}. Since the bark changed, the average moth has gotten <b>${direction}</b>. `;
      if ((barkIsDark && direction === "darker") || (!barkIsDark && direction === "lighter")) {
        result += `${barkIsDark ? "Dark" : "Light"} moths now match the bark, so they survive more often: ` +
          "their <b>fitness</b> is higher here.";
      }
      prediction = null;
    }

    setTimeout(function () {
      setStep(1, result + " Each moth is still a slightly different shade (<b>variation</b>). " +
        "Find the ones that stand out!");
      setBusy(false);
    }, STEP_DELAY);
  }, STEP_DELAY);
}

// Replaces the moths with the next generation (instantly; also used by autoBird)
function endRound() {
  nextGeneration();
  generation++;
  eaten = 0;
  showGeneration();
  document.getElementById("end-round").textContent = "I can't find any more";
}

// For testing from the console: plays rounds automatically, like a player would.
// Each pick is random, but moths that stand out from the bark are much more
// likely to be picked. Returns the average shade after each round.
// Example: autoBird(10)
function autoBird(rounds = 1) {
  const averages = [];
  for (let r = 0; r < rounds; r++) {
    for (let k = 0; k < QUOTA; k++) {
      const alive = moths.filter((moth) => moth.alive);
      const weights = alive.map((moth) => (moth.shade - barkShade) ** 2 + 1);
      let pick = Math.random() * weights.reduce((sum, w) => sum + w, 0);
      let i = 0;
      while (pick > weights[i]) {
        pick -= weights[i];
        i++;
      }
      alive[i].alive = false;
    }
    endRound();
    averages.push(Math.round(moths.reduce((sum, moth) => sum + moth.shade, 0) / moths.length));
  }
  return averages;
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
setStep(1, "Every moth is a slightly different shade (<b>variation</b>). Tap the moths you can spot!");

// Start button: style.css does the zoom
document.getElementById("start").addEventListener("click", function () {
  document.body.classList.add("playing");
});

// Factory button: first asks the player to predict what will happen
document.getElementById("switch-bark").addEventListener("click", function () {
  const toDark = barkShade === LIGHT_BARK;
  document.getElementById("predict-question").innerHTML = toDark
    ? "The factories are about to fill the air with soot, and the bark will turn <b>dark</b>. " +
      "Which moths do you think will survive best now?"
    : "The air is about to be cleaned up, and the bark will turn <b>light</b> again. " +
      "Which moths do you think will survive best now?";
  document.getElementById("predict").hidden = false;
  setBusy(true);
});

// After the prediction: starting the factories darkens the bark with soot and
// fills the sky with smoke; cleaning up the air turns it light again.
document.querySelectorAll("#predict button").forEach(function (button) {
  button.addEventListener("click", function () {
    document.getElementById("predict").hidden = true;
    setBusy(false);
    prediction = {
      choice: button.textContent,
      generation: generation,
      average: moths.reduce((sum, moth) => sum + moth.shade, 0) / moths.length,
    };

    barkShade = barkShade === LIGHT_BARK ? DARK_BARK : LIGHT_BARK;
    const smoky = barkShade === DARK_BARK;
    document.body.classList.toggle("smoky", smoky);
    document.getElementById("switch-bark").textContent = smoky ? "Clean up the air" : "Start the factories";
    recolorBark();
    drawShadeBar();
    setStep(eaten > 0 ? 2 : 1, "The bark has changed. The moths are the same as before. " +
      "Which ones stand out now?");
  });
});

// About panel tabs: show the clicked tab's text, hide the others
document.querySelectorAll(".tabs button").forEach(function (tab) {
  tab.addEventListener("click", function () {
    document.querySelectorAll(".tabs button").forEach(function (other) {
      other.setAttribute("aria-selected", other === tab);
      document.getElementById(other.dataset.tab).hidden = other !== tab;
    });
  });
});

// "I can't find any more" button ends the round early.
// Once the bird has eaten its quota, the same button says "Next generation".
document.getElementById("end-round").addEventListener("click", playNextGeneration);
