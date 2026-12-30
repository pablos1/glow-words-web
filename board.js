// Where everything goes on each shape of screen, in points. The positions come from Board.swift:
// the approved 390 × 844 design, a shorter and wider one, and two whose halves keep to themselves,
// for an open iPhone Duo, tablets and computers.

/** The size each part is drawn at. The board only scales it evenly. */
export const natural = {
  pip: [130, 130], moon: [68, 68], bar: [342, 56], speaker: [104, 104], look: [80, 80], next: [270, 88], play: [270, 88],
  prompt: [390, 36], tree: [390, 844], title: [280, 66], grownUps: [48, 48], dots: [200, 12], card: [342, 286],
  choice0: [154, 170], choice1: [154, 170], choice2: [154, 170], choice3: [154, 170], tray: [342, 128],
  tiles: [342, 270], lantern: [240, 272], praise: [342, 56], path: [342, 330], gate: [342, 300],
};

const four = (x, y, dx, dy, w) =>
  Object.fromEntries([0, 1, 2, 3].map((i) => [`choice${i}`, [x + (i % 2) * dx, y + (i >> 1) * dy, w]]));

// Each part is [x, y, width]. Where it moves between screens, it lists them, and `else` is the rest.
const boards = {
  phone: {
    size: [390, 844],
    trunkEnd: 720,
    parts: {
      pip: { garden: [292, 560, 92], meet: [146, 452, 128], find: [262, 140, 96], build: [262, 140, 96], lit: [145, 572, 104], level: [145, 572, 104], else: [140, 122, 110] },
      moon: { garden: [36, 548, 68], meet: [290, 492, 72], else: [318, 60, 48] },
      speaker: { meet: [30, 462, 104], else: [143, 140, 104] }, look: [37, 152, 80],
      bar: [24, 56, 342], next: [60, 700, 270], play: [60, 700, 270], prompt: [0, 726, 390], tree: [0, 0, 390],
      title: [24, 51, 280], grownUps: [318, 56, 48], dots: [95, 808, 200], card: [24, 140, 342],
      ...four(30, 282, 176, 192, 154),
      tray: [24, 272, 342], tiles: [24, 444, 342], lantern: [75, 176, 240], praise: [24, 504, 342], path: [24, 160, 342], gate: [24, 250, 342],
    },
  },
  // A closed iPhone Duo, or a phone's browser tab, where the toolbars take some height.
  short: {
    size: [466, 678],
    trunkEnd: 640,
    parts: {
      pip: { garden: [356, 456, 88], meet: [171, 434, 124], find: [318, 88, 100], build: [318, 88, 100], lit: [189, 472, 88], level: [189, 472, 88], else: [178, 100, 110] },
      moon: { garden: [30, 468, 64], meet: [346, 462, 64], build: [16, 566, 48], else: [52, 112, 48] },
      speaker: { meet: [45, 440, 104], else: [181, 88, 104] }, look: [68, 100, 80],
      bar: [62, 20, 342], next: [98, 566, 270], play: [98, 552, 270], prompt: [38, 634, 390], tree: [38, -26, 390],
      title: [28, 24, 280], grownUps: [390, 22, 48], dots: [133, 656, 200], card: [45, 92, 376],
      ...four(57, 218, 198, 198, 154),
      tray: [45, 208, 376], tiles: [76, 380, 314], lantern: [119, 122, 228], praise: [62, 408, 342], path: [62, 100, 342], gate: [45, 226, 376],
    },
  },
  // Look and listen on the left, tap on the right.
  wide: {
    size: [951, 669],
    trunkEnd: 720,
    parts: {
      pip: { garden: [616, 216, 190], meet: [621, 104, 180], find: [154, 130, 170], build: [306, 112, 130], lit: [626, 238, 170], level: [626, 238, 170], else: [139, 220, 200] },
      moon: { garden: [528, 170, 84], find: [378, 112, 60], gate: [378, 112, 60], else: [828, 56, 68] },
      speaker: { meet: [648, 330, 125], find: [171, 330, 136], else: [160, 118, 125] }, look: [36, 130, 100],
      bar: [52, 30, 376], next: [549, 504, 324], play: [542, 456, 338], prompt: [25, 520, 429], tree: [34, -70, 410],
      title: [527, 58, 308], grownUps: [856, 56, 56], dots: [601, 604, 220], card: [34, 170, 410],
      ...four(503, 108, 224, 240, 192),
      tray: [34, 298, 410], tiles: [497, 166, 428], lantern: [83, 184, 312], praise: [515, 134, 392], path: [34, 150, 410], gate: [515, 162, 392],
    },
  },
  // Look and listen on top, tap below.
  tall: {
    size: [669, 951],
    trunkEnd: 860,
    parts: {
      pip: { garden: [446, 508, 150], meet: [270, 528, 180], find: [229, 142, 210], build: [264, 116, 136], lit: [264, 592, 140], level: [264, 592, 140], else: [234, 192, 200] },
      moon: { garden: [96, 524, 90], meet: [510, 558, 84], else: [540, 64, 72] },
      speaker: { meet: [106, 560, 132], find: [62, 628, 130], else: [48, 556, 130] }, look: [63, 726, 100],
      bar: [40, 46, 376], next: [159, 762, 351], play: [152, 704, 364],
      prompt: { build: [100, 874, 468], else: [81, 388, 507] },
      tree: [149, 0, 370], title: [40, 45, 280], grownUps: [572, 52, 56], dots: [224, 868, 220], card: [146, 128, 376],
      ...four(250, 500, 190, 206, 168),
      tray: [112, 268, 445], tiles: [216, 518, 410], lantern: [208, 146, 252], praise: [95, 512, 479], path: [163, 116, 342], gate: [129, 518, 410],
    },
  },
};

// The home screen app on a closed iPhone Duo has the camera and the clock in the top right corner.
const clearOfCamera = { bar: [24, 20, 342], grownUps: [330, 22, 48] };

/** How far each half slides away from the fold. Half folded, 40 points around it stay empty. */
const foldShift = 12;

/**
 * Picks a board from the room there is, and where it goes in the window.
 * `fold` is null, or the bend of a half-folded screen: { across: true } when it runs side to side,
 * with `from` and `to` in window points. `corner` says the top right corner is taken, and `top` how
 * many points at the top the clock and camera take.
 */
export function boardFor(width, height, { fold = null, corner = false, top: taken = 0 } = {}) {
  const shape = fold ? (fold.across ? "tall" : "wide")
    : width < height * 0.55 ? "phone" : width > height ? "wide" : width < 560 ? "short" : "tall";
  const { size: [w, h], trunkEnd, parts } = boards[shape];
  let scale = Math.min(width / w, height / h);
  let left = (width - w * scale) / 2, top = (height - h * scale) / 2;
  if (fold) {
    // Put the middle of the board on the bend, wherever browser toolbars have moved it.
    const middle = (fold.from + fold.to) / 2, room = Math.min(middle, (fold.across ? height : width) - middle);
    scale = Math.min(scale, room / ((fold.across ? h : w) / 2));
    left = fold.across ? (width - w * scale) / 2 : middle - (w * scale) / 2;
    top = fold.across ? middle - (h * scale) / 2 : (height - h * scale) / 2;
  }
  return {
    shape, size: [w, h], trunkEnd, scale, left, top,
    /** [x, y, scale] for a part on a screen. */
    place(part, screen) {
      const spots = (corner && shape === "short" && clearOfCamera[part]) || parts[part];
      let [x, y, partWidth] = Array.isArray(spots) ? spots : (spots[screen] ?? spots.else);
      // On an open iPhone Duo the clock and camera sit in the top right corner, over the garden button.
      if (part === "grownUps" && (shape === "wide" || shape === "tall")) y = Math.max(y, (taken - top) / scale);
      const partScale = partWidth / natural[part][0];
      if (fold?.across) y += y + (natural[part][1] * partScale) / 2 < h / 2 ? -foldShift : foldShift;
      else if (fold) x += x + partWidth / 2 < w / 2 ? -foldShift : foldShift;
      return [x, y, partScale];
    },
  };
}
