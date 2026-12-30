// Draws the game and connects it to the sound, the clock and the saved progress.
import { Game, praises } from "./game.js";
import { boardFor, natural } from "./board.js";
import { Sound } from "./sound.js";
import { sets, listName, sentenceParts, tree, treeCount, words, wordsPerTree } from "./words.js";

// MARK: Small helpers

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "style") Object.assign(node.style, value);
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

/** Turns a fixed drawing from this file into an element. Never pass it anything else. */
function svg(markup) {
  const holder = document.createElement("div");
  holder.innerHTML = markup;
  return holder.firstElementChild;
}

const pen = document.createElement("canvas").getContext("2d");
/** The largest size, up to `size`, at which `text` fits on one line of `width`. */
function fit(text, size, width) {
  pen.font = `700 ${size}px Andika, "Trebuchet MS", sans-serif`;
  const needed = pen.measureText(text).width;
  return `${needed > width ? (size * width) / needed : size}px`;
}

const px = (n) => `${n}px`;

const stroke = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
const icons = {
  home: `<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" stroke-width="2.4" ${stroke}><path d="M3 11.5 12 4l9 7.5M5.500 10v10h13V10"/></svg>`,
  people: `<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" stroke-width="2.2" ${stroke}><circle cx="9" cy="7" r="3.5"/><path d="M2.5 20c0-4 3-6.5 6.5-6.5s6.5 2.5 6.5 6.5"/><circle cx="18" cy="11.5" r="2.3"/><path d="M18 16.5c2 0 3.5 1.4 3.5 3.5"/></svg>`,
  play: `<svg aria-hidden="true" width="34" height="38" viewBox="0 0 34 38"><path d="M5 5 30 19 5 33Z" fill="currentColor" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/></svg>`,
  arrow: `<svg aria-hidden="true" width="60" height="44" viewBox="0 0 60 44" stroke-width="8" ${stroke}><path d="M6 22h46M36 6l16 16-16 16"/></svg>`,
  eye: `<svg aria-hidden="true" width="52" height="52" viewBox="0 0 24 24" stroke-width="2.2" ${stroke}><path d="M2 12C5 7 8.500 5 12 5s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7Z"/><circle cx="12" cy="12" r="3.200" fill="currentColor"/></svg>`,
  speaker: `<svg aria-hidden="true" width="56" height="56" viewBox="0 0 24 24" stroke-width="2.2" ${stroke}><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z" fill="currentColor"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.200a8.200 8.200 0 0 1 0 11.600"/></svg>`,
};

const stars = [[28, 262, 2.5], [120, 128, 2], [236, 122, 3], [366, 214, 2.5], [352, 452, 2], [18, 438, 3], [196, 250, 2], [64, 560, 2], [250, 596, 2.5]];
// More sky needs more stars. These show on an open iPhone Duo, tablets and computers.
const moreStars = [[60, 40, 2], [150, 70, 2.5], [205, 180, 2], [300, 60, 2], [330, 330, 2.5], [90, 370, 2], [220, 440, 2.5], [276, 262, 2], [140, 500, 2], [376, 80, 2.5], [10, 120, 2]];
const starDots = (list) => list.map(([x, y, r]) => `<circle cx="${(x / 390) * 100}%" cy="${(y / 844) * 100}%" r="${r}"/>`).join("");
const sky = svg(`<svg id="sky" aria-hidden="true"><g fill="#C9D8FF">${starDots(stars)}<g id="more-stars">${starDots(moreStars)}</g></g>
<svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="none">
<path d="M0 640C70 580 140 590 210 624 280 656 340 620 390 590V844H0Z" fill="#1E3A78"/>
<path d="M0 712C90 664 170 672 240 696 300 716 350 700 390 682V844H0Z" fill="#0F1D45"/></svg></svg>`);

const treeDrawing = (end) => `<svg aria-hidden="true" width="390" height="844" viewBox="0 0 390 844">
<path d="M168 ${end}Q184 600 176 400H216Q208 600 228 ${end}Z" fill="#6B4A6E"/>
<path d="M190 520Q120 500 104 400M202 540Q276 510 290 400" stroke="#6B4A6E" stroke-width="16" fill="none" stroke-linecap="round"/>
<g fill="#1F6475"><circle cx="92" cy="300" r="86"/><circle cx="298" cy="300" r="86"/><circle cx="195" cy="236" r="112"/><circle cx="195" cy="350" r="92"/></g>
<g fill="#2A7C88"><circle cx="110" cy="232" r="54"/><circle cx="286" cy="236" r="50"/><circle cx="200" cy="190" r="58"/></g></svg>`;

const pipDrawing = `<svg role="img" aria-label="Pip the firefly" viewBox="0 0 120 130">
<ellipse cx="22" cy="66" rx="24" ry="14" fill="#C9D8FF" transform="rotate(28 22 66)"/><ellipse cx="98" cy="66" rx="24" ry="14" fill="#C9D8FF" transform="rotate(-28 98 66)"/>
<circle cx="60" cy="98" r="40" fill="#FFD34E" opacity=".25"/><path d="M36 74Q34 124 60 126 86 124 84 74Z" fill="#FFD34E"/>
<path d="M37 94h46M41 110h38" stroke="#E8A92A" stroke-width="5" stroke-linecap="round"/>
<path d="M46 20Q40 4 28 6M74 20Q80 4 92 6" stroke="#FF9C85" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="27" cy="7" r="6" fill="#FFD34E"/><circle cx="93" cy="7" r="6" fill="#FFD34E"/>
<circle cx="60" cy="50" r="36" fill="#FF9C85"/><circle cx="46" cy="46" r="12" fill="#fff"/><circle cx="74" cy="46" r="12" fill="#fff"/>
<circle cx="48" cy="47" r="6.500" fill="#14213D"/><circle cx="72" cy="47" r="6.500" fill="#14213D"/><circle cx="50" cy="44" r="2.200" fill="#fff"/><circle cx="74" cy="44" r="2.200" fill="#fff"/>
<path d="M47 65Q60 78 73 65Z" fill="#14213D" stroke="#14213D" stroke-width="3" stroke-linejoin="round"/></svg>`;

// MARK: The game, its sound and its saved progress

const saveKey = "glow-words";
function load() {
  try {
    return JSON.parse(localStorage.getItem(saveKey));
  } catch {
    return null;
  }
}

/** Whole days on the device's own calendar, so a new day starts at local midnight. */
function today() {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
}

const sound = new Sound();
const game = new Game({
  progress: load(),
  today,
  speak: (names) => sound.say(names),
  ring: (name) => sound.ring(name),
  save(progress) {
    try {
      localStorage.setItem(saveKey, JSON.stringify(progress));
    } catch (error) {
      console.error("Could not save progress:", error);
    }
  },
  later: (ms, action) => setTimeout(action, ms),
  changed: () => render(),
});

// MARK: Screens. Each builds its parts once and returns a function that updates them.

let board = boardFor(innerWidth, innerHeight);

/** Something the board places. */
function part(name, tag, props = {}, ...children) {
  const [width, height] = natural[name];
  const node = h(tag, { ...props, className: `part ${props.className ?? name}`, style: { width: px(width), height: px(height) } }, ...children);
  node.dataset.part = name;
  return node;
}

const speaker = () => part("speaker", "button", { "aria-label": "Hear the word", onclick: () => game.hearAgain() }, svg(icons.speaker));
const next = () => part("next", "button", { className: "big", "aria-label": "Next", onclick: () => game.next() }, svg(icons.arrow));

/** The home button and one little lantern for each word of this level. */
function lessonBar() {
  const total = wordsPerTree, done = game.levelDone;
  const lanterns = Array.from({ length: total }, (_, i) => h("i", { className: i < done ? "done" : i === done ? "now" : "" }));
  return part("bar", "div", {},
    h("button", { className: "round", "aria-label": "Back to the garden", onclick: () => game.home() }, svg(icons.home)),
    h("div", { className: "steps", role: "img", "aria-label": `Level ${game.level}, ${done} of ${total} words lit` }, ...lanterns));
}

function wiggle(node, what) {
  node.classList.remove("wiggle-0", "wiggle-1");
  if (game.wiggling === what) node.classList.add(`wiggle-${game.wiggleCount % 2}`);
}

const spots = [
  [44, 140], [156, 118], [268, 140],
  [10, 258], [106, 250], [206, 250], [302, 258],
  [60, 376], [156, 376], [252, 376],
];

/** Paper stars and strips flying out from the middle of whatever holds it. `reach` is how far, in points. */
function burst(count, reach) {
  const colors = ["#FFD34E", "#FF9C85", "#C9D8FF", "#FFE9A3", "#5FD0C5"];
  return h("div", { className: "burst", "aria-hidden": "true" }, ...Array.from({ length: count }, (_, i) => {
    // The golden angle spreads the pieces evenly, whatever their number.
    const angle = i * 2.399963, far = reach * (0.55 + (0.45 * ((i * 7) % 10)) / 9);
    const piece = h("i", { className: i % 3 ? "" : "star", style: { background: colors[i % colors.length] } });
    for (const [name, value] of [["--x", px(Math.cos(angle) * far)], ["--y", px(Math.sin(angle) * far)],
      ["--fall", px(reach * 0.5)], ["--turn", `${(i * 47) % 360}deg`]]) piece.style.setProperty(name, value);
    return piece;
  }));
}

const screens = {
  garden() {
    const lanterns = spots.map(([x, y], i) => {
      const button = h("button", { onclick: () => game.tapLantern(tree(game.tree)[i]) });
      return h("div", { className: "lantern", style: { left: px(x), top: px(y) } }, h("div", { className: "cap" }), button);
    });
    const branches = part("tree", "div", {}, svg(treeDrawing(board.trunkEnd)), ...lanterns);
    onSwipe(branches, (by) => game.showTree(game.tree + by));
    const title = h("h1"), levelLine = h("p");
    // There are too many trees for a dot each, so the dots show the ones around this tree.
    const shownDots = Math.min(7, treeCount);
    const firstDot = () => Math.min(Math.max(game.tree - (shownDots >> 1), 0), treeCount - shownDots);
    const dots = Array.from({ length: shownDots }, (_, i) => h("button", { onclick: () => game.showTree(firstDot() + i) }));
    return {
      parts: [
        branches, part("title", "div", {}, title, levelLine),
        part("grownUps", "button", { className: "round", "aria-label": "Grown-ups", onclick: () => game.openGate() }, svg(icons.people)),
        part("play", "button", { className: "big", onclick: () => game.play() }, svg(icons.play), "Play"),
        part("dots", "div", { className: "dots row" }, ...dots),
      ],
      update() {
        title.textContent = game.allLit ? "All lit up!" : "Glow Words";
        levelLine.textContent = `Level ${game.tree + 1}: ${game.litInTree(game.tree)} of ${wordsPerTree}`;
        const first = firstDot();
        dots.forEach((dot, i) => {
          dot.setAttribute("aria-current", first + i === game.tree);
          dot.setAttribute("aria-label", `Tree ${first + i + 1} of ${treeCount}`);
        });
        tree(game.tree).forEach((word, i) => {
          const button = lanterns[i].querySelector("button"), lit = game.isLit(word);
          button.className = lit ? "lit" : "";
          button.textContent = lit ? word.text : "";
          button.setAttribute("aria-label", lit ? word.text : "A lantern to light");
          button.style.fontSize = fit(word.text, 28, 66);
        });
      },
    };
  },

  meet() {
    const { word } = game, count = word.letters.length;
    const width = Math.min(74, (318 - 4 * (count - 1)) / count);
    // m and w are wider than their tile at full size.
    const size = ((/[mw]/i.test(word.text) ? 78 : 92) * width) / 74;
    const letters = word.letters.map((letter, i) =>
      h("button", {
        "aria-label": `Letter ${letter}`, onclick: () => game.tapLetter(i),
        style: { width: px(width), fontSize: px(size), borderRadius: px(Math.min(24, width / 3)) },
      }, letter));
    const [before, key, after] = sentenceParts(word), arrow = next();
    return {
      parts: [
        lessonBar(),
        part("card", "div", {}, h("div", { className: "letters" }, ...letters),
          h("p", { className: "sentence", style: { fontSize: fit(word.sentence, 32, 290) } }, before, h("strong", {}, key), after)),
        speaker(), arrow,
      ],
      update() {
        arrow.disabled = !game.canGoOn;
        // The first letter still to tap hops, until the arrow is ready.
        const wanted = game.canGoOn ? -1 : letters.findIndex((_, i) => !game.tapped.has(i));
        letters.forEach((button, i) => {
          button.classList.toggle("on", game.tapped.has(i));
          button.classList.toggle("wanted", i === wanted);
        });
      },
    };
  },

  find() {
    const choices = game.choices.map((choice, i) => {
      const button = h("button", { onclick: () => game.choose(choice), style: { fontSize: fit(choice, 46, 132) } }, choice);
      const lantern = h("div", {}, h("div", { className: "cap" }), button);
      return { choice, button, lantern, part: part(`choice${i}`, "div", { className: "choice" }, lantern) };
    });
    return {
      parts: [lessonBar(), speaker(), ...choices.map((c) => c.part), part("prompt", "p", {}, "Tap the word you hear")],
      update() {
        for (const { choice, button, lantern } of choices) {
          const isWord = choice === game.word.text;
          button.className =
            isWord && game.foundIt ? "found"
            : isWord && game.wrongChoices.length ? "hint" // after a wrong pick, the right lantern gets a glowing edge
            : game.wrongChoices.includes(choice) ? "wrong" : "";
          if (isWord && game.foundIt && !lantern.querySelector(".burst")) lantern.append(burst(14, 120));
          wiggle(lantern, choice);
        }
      },
    };
  },

  build() {
    const { word } = game, count = word.letters.length;
    const width = Math.min(70, (318 - 8 * (count - 1)) / count);
    const slots = word.letters.map(() =>
      h("span", { style: { width: px(width), fontSize: px(64 * Math.min(1, width / 62)), borderRadius: px(Math.min(20, width / 3)) } }));
    const [size, side, gap] = game.tiles.length <= 6 ? [92, 10, 22] : [72, 6, 14];
    const tiles = game.tiles.map((tile) => ({
      tile,
      button: h("button", {
        "aria-label": `Letter ${tile.letter}`, onclick: () => game.tapTile(tile),
        style: { width: px(size), height: px(size), fontSize: px(size * 0.61), lineHeight: px(size - 12), borderRadius: px(size * 0.29) },
      }, tile.letter),
    }));
    const holder = part("tiles", "div", {}, ...tiles.map((t) => t.button));
    holder.style.padding = `0 ${px(side)}`;
    holder.style.columnGap = px(gap);
    const prompt = part("prompt", "p");
    const look = part("look", "button", { "aria-label": "See the word again", onclick: () => game.lookAgain() }, svg(icons.eye));
    return {
      parts: [lessonBar(), speaker(), look, part("tray", "div", {}, ...slots), holder, prompt],
      update() {
        slots.forEach((slot, i) => {
          const filled = i < game.placed.length;
          slot.textContent = filled ? word.letters[i] : "";
          slot.className = filled ? "on" : "";
        });
        prompt.textContent = game.wrongLetter ? `You picked “${game.wrongLetter}”` : "Build the word you hear";
        holder.classList.toggle("resting", game.wrongLetter !== null);
        for (const { tile, button } of tiles) {
          button.disabled = game.placed.includes(tile.id);
          wiggle(button, `tile${tile.id}`);
        }
      },
    };
  },

  lit() {
    const { text } = game.word;
    return {
      parts: [
        lessonBar(),
        part("lantern", "div", { className: "lit-lantern" }, burst(48, 230),
          h("div", { className: "glowing" }, h("div", { className: "cap" }), h("p", { style: { fontSize: fit(text, 88, 212) } }, text))),
        part("praise", "h2", {}, praises[game.praise]),
        next(),
      ],
      update() {},
    };
  },

  /** Ten more words are lit: the way through the levels, with the new one glowing. */
  level() {
    // The level just finished comes first, then the new one and what lies ahead.
    const count = 5, first = Math.min(Math.max(game.level - 1, 1), treeCount - count + 1);
    const at = (i) => [35 + 68 * i, i % 2 ? 180 : 250];
    const steps = Array.from({ length: count }, (_, i) => first + i);
    const lines = steps.slice(1).map((level, i) =>
      `<path d="M${at(i)}L${at(i + 1)}" ${level <= game.level ? 'stroke="#FFD34E"' : 'stroke="#6F8AC8" stroke-dasharray="1 12"'}/>`);
    return {
      parts: [
        lessonBar(),
        part("path", "div", {}, burst(60, 260),
          h("h2", {}, game.allLit ? "You did it!" : `Level ${game.level}!`), h("p", {}, `${game.litCount} words lit up`),
          svg(`<svg aria-hidden="true" width="342" height="330" fill="none" stroke-width="6" stroke-linecap="round">${lines.join("")}</svg>`),
          ...steps.map((level, i) => h("i", {
            className: level === game.level ? "new" : level < game.level ? "on" : "", "aria-hidden": "true",
            style: { left: px(at(i)[0]), top: px(at(i)[1]) },
          }, String(level)))),
        next(),
      ],
      update() {},
    };
  },

  gate() {
    const { a, b, choices } = game.sum;
    return {
      parts: [part("gate", "div", {}, h("h2", {}, "Grown-ups only"), h("p", {}, `What is ${a} × ${b}?`),
        h("div", {}, ...choices.map((n) => h("button", { onclick: () => game.answer(n) }, String(n)))),
        h("button", { onclick: () => game.home() }, "Back to the garden"))],
      update() {},
    };
  },
};

/** The grown-ups page scrolls and uses the text size of the page, so it sits outside the stage. */
function parentsPage() {
  const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
  const mixups = game.needsPractice.slice(0, 3).map(({ word, other, times: n, due }) =>
    h("div", { className: "mixup" }, h("strong", {}, word),
      h("span", {}, `Mixed up with “${other}” ${times(n)}. It will come back ${due > today() ? "tomorrow" : "in the next round"}.`)));
  const music = h("button", {
    className: "switch", role: "switch", "aria-label": "Night garden music", onclick: () => game.setMusic(!game.progress.musicOn),
  });
  const latest = game.latestWord;
  // Resetting can't be undone, so it asks first, in place.
  const reset = h("div", { className: "setting reset" });
  const askToReset = (asking) => {
    reset.replaceChildren(...(asking ? [
      h("p", { role: "alert" }, "Every lantern goes dark. This can’t be undone."),
      h("button", { className: "pill", onclick: () => askToReset(false) }, "Keep"),
      h("button", { className: "pill danger", onclick: () => { game.resetProgress(); parents.replaceChildren(...parentsPage().parts); update(); } }, "Reset"),
    ] : [
      h("span", {}, "Reset progress"),
      h("button", { className: "pill", "aria-label": "Reset progress", onclick: () => askToReset(true) }, "Reset"),
    ]));
    if (asking) reset.scrollIntoView({ block: "nearest" });
  };
  askToReset(false);
  const page = h("div", { className: "page" },
    h("header", {}, h("h2", {}, "Grown-ups"), h("button", { className: "finish", onclick: () => game.home() }, "Done")),
    h("div", { className: "half" }, h("section", {},
      h("p", { className: "count" }, h("strong", {}, String(game.litCount)), ` of ${words.length} words lit`),
      h("div", { className: "sets" }, ...sets.map(({ name, words }) => {
        const lit = words.filter((w) => game.isLit(w)).length;
        return h("div", {}, h("span", {}, name),
          h("div", { className: "meter", "aria-hidden": "true" }, h("i", { style: { width: `${(lit / words.length) * 100}%` } })),
          h("span", {}, `${lit} of ${words.length}`));
      }))),
    h("section", {}, h("h3", {}, "Needs more practice"),
      ...(mixups.length ? mixups : [h("p", {}, "Nothing right now. Mixed-up words will show here.")]))),
    h("div", { className: "half" }, h("section", {}, h("h3", {}, "Try it off screen"),
      h("p", {}, latest
        ? `In tonight’s story, see who can spot the word “${latest}” first.`
        : "Light the first lantern together and read its word out loud.")),
    h("section", {},
      h("div", { className: "setting" }, h("span", {}, "Night garden music"), music),
      h("div", { className: "setting" }, h("span", {}, "Word list"), h("strong", {}, listName)), reset)));
  return {
    parts: [page],
    update() {
      music.setAttribute("aria-checked", game.progress.musicOn);
    },
  };
}

function onSwipe(node, act) {
  let from = null, swiped = false;
  node.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; swiped = false; });
  node.addEventListener("pointerup", (e) => {
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1];
    from = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    swiped = true;
    act(dx < 0 ? 1 : -1);
  });
  // A swipe that starts on a lantern is not a tap on it.
  node.addEventListener("click", (e) => { if (swiped) e.stopPropagation(); swiped = false; }, true);
}

// MARK: Drawing

const moon = part("moon", "div", { "aria-hidden": "true" });
const pip = part("pip", "div", {}, svg(pipDrawing));
const screenLayer = h("div");
const stage = h("main", { id: "stage", tabIndex: -1 }, moon, screenLayer, pip);
const parents = h("main", { id: "parents", hidden: true, tabIndex: -1 });
// As wide and as high as the clock and camera around the page, such as the column beside a closed iPhone Duo's home screen apps.
const corner = h("div", { id: "corner" });
let shown = null, update = () => {};

function render() {
  if (shown !== game.screen) {
    const moved = shown !== null;
    shown = game.screen;
    const isParents = shown === "parents";
    const screen = isParents ? parentsPage() : screens[shown]();
    update = screen.update;
    (isParents ? parents : screenLayer).replaceChildren(...screen.parts);
    stage.hidden = isParents;
    parents.hidden = !isParents;
    // Otherwise keyboards and screen readers lose their place when the tapped button goes away.
    if (moved) (isParents ? parents : stage).focus({ preventScroll: true });
    placeAll();
  }
  update();
  sound.setMusic(game.progress.musicOn);
}

function placeAll() {
  for (const node of stage.querySelectorAll(".part")) {
    const [x, y, scale] = board.place(node.dataset.part, game.screen);
    node.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }
}

/**
 * The bend of a half-folded screen, or null. Browsers report it through the Viewport Segments and
 * Device Posture APIs. In Safari 27.1 on iPhone Duo both are still behind feature flags; without
 * them a half-folded phone gets the open layout, where nothing lies on the fold either.
 */
function findFold(width, height) {
  if (navigator.devicePosture && navigator.devicePosture.type !== "folded") return null;
  const [a, b] = window.viewport?.segments ?? [];
  if (a && b) {
    const across = b.top >= a.bottom;
    return across ? { across, from: a.bottom, to: b.top } : { across, from: a.right, to: b.left };
  }
  if (!navigator.devicePosture) return null;
  const across = height > width, middle = (across ? height : width) / 2;
  return { across, from: middle - 20, to: middle + 20 };
}

function resize() {
  // The sky fills the window on every phone, toolbars or not, so measure it.
  const { width, height } = sky.getBoundingClientRect();
  const before = board.shape, fold = findFold(width, height);
  board = boardFor(width, height, { fold, corner: corner.offsetWidth > 24, top: corner.offsetHeight });
  Object.assign(stage.style, {
    width: px(board.size[0]), height: px(board.size[1]),
    transform: `translate(${board.left}px, ${board.top}px) scale(${board.scale})`,
  });
  // The grown-ups page splits in two at the fold, and also on an open but flat screen.
  parents.dataset.split = fold?.across ? "rows" : board.shape === "wide" && width > 800 ? "columns" : "";
  parents.style.setProperty("--from", px(fold?.from ?? width / 2 - 20));
  parents.style.setProperty("--to", px(fold?.to ?? width / 2 + 20));
  sky.querySelector("#more-stars").style.display = width > 600 ? "" : "none";
  if (board.shape !== before && shown === "garden") shown = null; // the trunk has another length
  render();
  placeAll();
}

// MARK: Start

await Promise.allSettled([document.fonts.load("700 40px Andika"), document.fonts.load("400 40px Andika")]);
document.body.append(h("div", { id: "app" }, corner, sky, stage, parents));
resize();
new ResizeObserver(resize).observe(sky);
navigator.devicePosture?.addEventListener("change", resize);
for (const axis of ["horizontal", "vertical"]) {
  matchMedia(`(${axis}-viewport-segments: 2)`).addEventListener("change", resize);
}

let prepared = false;
for (const type of ["touchend", "click", "keydown"]) {
  document.addEventListener(type, () => {
    sound.unlock();
    if (prepared) return;
    prepared = true;
    sound.prepare(game.clipsByUrgency);
  }, { capture: true });
}
document.addEventListener("keydown", (e) => {
  if (game.screen === "garden" && e.key === "ArrowRight") game.showTree(game.tree + 1);
  if (game.screen === "garden" && e.key === "ArrowLeft") game.showTree(game.tree - 1);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return sound.rest();
  sound.wake();
  game.refresh();
});
document.addEventListener("gesturestart", (e) => e.preventDefault()); // no pinch zoom in Safari
document.addEventListener("contextmenu", (e) => e.preventDefault());

navigator.storage?.persist?.().catch(() => {});
navigator.serviceWorker?.register("sw.js").catch((error) => console.error("Won't work offline:", error));
