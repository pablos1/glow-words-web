// The whole game, with no drawing and no sound. A port of Game.swift and GameProgress.swift.
// Days are whole-number day counts, so tests need no clock.
import { words, byText, tree, treeCount, treeIndexOf, wordsPerTree } from "./words.js";

/** Said after spelling a word, a different one each time. The screen shows the main words of each. */
export const praises = [
  "Nice!", "Good job!", "Excellent!", "Great work!", "Way to go!", "You did it!",
  "Wonderful!", "Super spelling!", "Fantastic!", "Hooray!", "Amazing!", "You lit it up!",
];

const noteCount = 8;
export const clips = {
  word: (w) => `word.${w}`,
  sentence: (w) => `sentence.${w}`,
  find: "prompt.find",
  build: "prompt.build",
  says: "prompt.says",
  /** A letter's name, such as "bee". */
  letter: (l) => `letter.${l.toLowerCase()}`,
  picked: "prompt.picked",
  praise: (i) => `praise.${i}`,
  treeLit: "cheer.tree",
  allLit: "cheer.all",
  level: (n) => `level.${n}`,
  // Not Pip's voice.
  chime: "sound.chime",
  celebrate: "sound.celebrate",
  /** A higher note for each letter placed. The scale has no wrong steps, so every word is a little tune. */
  note: (placed) => `sound.note-${Math.min(placed, noteCount)}`,
  miss: "sound.miss", // soft and low, for a letter that doesn't come next
};
const alphabet = [..."abcdefghijklmnopqrstuvwxyz"];
const neededFor = (w) => [clips.word(w.text), clips.sentence(w.text), ...w.letters.map(clips.letter), ...w.distractors.map(clips.word)];

/** How many tiles to spell from. Up to six stay big, and the rest are letters the word doesn't have. */
const tileCount = (length) => (length <= 3 ? 6 : length === 4 ? 8 : 10);
/** How long the tiles rest after a wrong letter, so that tapping them all in turn isn't the quickest way. */
const restAfterMistake = 2000;

/** What gets saved. `saved` may come from an older or damaged save, so every field is checked. */
export function makeProgress(saved) {
  const s = saved && typeof saved === "object" ? saved : {};
  const map = (v, ok) =>
    Object.fromEntries(Object.entries(v && typeof v === "object" ? v : {}).filter(([k, x]) => byText.has(k) && ok(x)));
  return {
    /** Word → the day it was first lit. */
    lit: map(s.lit, Number.isInteger),
    /** Word → what it was mistaken for → how often, since it was last found without a mistake. */
    mixups: map(s.mixups, (x) => x && typeof x === "object" && Object.keys(x).length > 0),
    /** Word → the day it should come back for practice. */
    due: map(s.due, Number.isInteger),
    musicOn: s.musicOn !== false,
  };
}

export class Game {
  screen = "garden";
  tree = 0; // which tree the garden shows
  word = words[0];
  tapped = new Set(); // Meet: letters tapped
  choices = []; // Find
  wrongChoices = [];
  foundIt = false;
  tiles = []; // Build: { id, letter }
  placed = []; // Build: tile ids, in order
  wrongLetter = null; // Build: the letter just picked by mistake. No other can be picked while it is set.
  lookingBack = false; // Meet: she came back from Build to see the word
  wiggling = ""; // the choice or tile that was wrong
  wiggleCount = 0; // goes up on every wrong tap
  praise = 0; // Light it up: which of `praises` this word earned
  sum = { a: 7, b: 6, choices: [36, 42, 48] };

  #madeMistake = false;
  #lastWasReview = false; // practice and new words take turns, so practice never crowds out new ones
  #newlyLit = false; // this word lit a new lantern, rather than being practice
  #step = 0; // cancels a delayed step when the child has already moved on

  constructor({ progress, today, speak, ring, save, later, changed, random = Math.random }) {
    Object.assign(this, { progress: makeProgress(progress), today, speak, ring, save, later, changed, random });
    this.#showCurrentTree();
  }

  // What the garden shows

  /** The next word to learn, or undefined when every word is lit. */
  get nextNew() { return words.find((w) => !this.isLit(w)); }
  get allLit() { return !this.nextNew; }

  /** Lit words that were mixed up and are due for practice, the longest waiting first. */
  get reviews() {
    const { due } = this.progress, today = this.today();
    return words.filter((w) => this.isLit(w) && (due[w.text] ?? Infinity) <= today).sort((a, b) => due[a.text] - due[b.text]);
  }

  get litCount() { return words.filter((w) => this.isLit(w)).length; }
  isLit(w) { return w.text in this.progress.lit; }

  /** The word lit most recently. */
  get latestWord() {
    const { lit } = this.progress;
    return words.filter((w) => w.text in lit).reduce((best, w) => (best && lit[best] > lit[w.text] ? best : w.text), null);
  }

  /** Words for "Needs more practice", soonest and most mixed up first. */
  get needsPractice() {
    return Object.entries(this.progress.mixups)
      .map(([word, others]) => {
        const [other, times] = Object.entries(others).sort(([a, n], [b, m]) => m - n || (a < b ? -1 : 1))[0];
        return { word, other, times, due: this.progress.due[word] ?? 0 };
      })
      .sort((a, b) => a.due - b.due || b.times - a.times || (a.word < b.word ? -1 : 1));
  }

  showTree(i) {
    this.tree = Math.min(Math.max(i, 0), treeCount - 1);
    this.changed();
  }

  #showCurrentTree() {
    const next = this.nextNew?.text ?? this.latestWord;
    if (next) this.tree = treeIndexOf(next);
  }

  /** Call when the page comes back to the front: the day may have changed. */
  refresh() {
    if (this.screen === "garden") this.#showCurrentTree();
    this.changed();
  }

  // Levels. Each tree is one level.

  get level() { return Math.min(Math.floor(this.litCount / wordsPerTree) + 1, treeCount); }

  /** How many of this level's lanterns are lit. A level that was just finished still shows as full. */
  get levelDone() {
    const count = this.litCount;
    return this.#newlyLit || this.allLit ? ((count - 1) % wordsPerTree) + 1 : count % wordsPerTree;
  }

  get #finishedLevel() { return this.#newlyLit && this.levelDone === wordsPerTree; }
  litInTree(i) { return tree(i).filter((w) => this.isLit(w)).length; }

  // Moving around

  #go(screen) {
    this.#step += 1;
    Object.assign(this, { screen, tapped: new Set(), wrongChoices: [], foundIt: false, placed: [], wrongLetter: null, lookingBack: false, wiggling: "" });
  }

  home() {
    // Leaving right after the last lantern of a level must not skip its celebration.
    if (this.screen === "lit" && this.#finishedLevel) return this.next();
    this.#newlyLit = false;
    this.#go("garden");
    this.#showCurrentTree();
    this.changed();
  }

  /** Goes on for as long as the child wants. There is no daily limit. */
  play() {
    const review = this.reviews[0], fresh = this.nextNew;
    if (review && (!fresh || !this.#lastWasReview)) this.#meet(review);
    else this.#meet(fresh ?? this.#shuffled(words.filter((w) => w !== this.word))[0]);
  }

  tapLantern(w) {
    if (this.isLit(w)) this.speak([clips.word(w.text)]);
    else this.play();
  }

  #meet(w) {
    this.word = w;
    this.#madeMistake = false;
    this.#newlyLit = false;
    this.#go("meet");
    this.speak([clips.word(w.text), clips.sentence(w.text)]);
    this.changed();
  }

  /** A new word waits until she has tapped every letter. */
  get canGoOn() {
    return this.screen !== "meet" || this.lookingBack || this.isLit(this.word) || this.tapped.size === this.word.letters.length;
  }

  next() {
    if (!this.canGoOn) return;
    if (this.lookingBack) {
      this.#startBuild();
    } else if (this.screen === "meet") {
      this.#go("find");
      this.choices = this.#shuffled([this.word.text, ...this.word.distractors]);
      this.speak([clips.find, clips.word(this.word.text)]);
      this.changed();
    } else if (this.screen === "lit") {
      if (!this.#finishedLevel) return this.play();
      this.#go("level");
      this.speak([clips.celebrate, clips.treeLit, this.allLit ? clips.allLit : clips.level(this.level)]);
      this.changed();
    } else if (this.screen === "level") {
      this.home();
    }
  }

  hearAgain() { this.speak([clips.word(this.word.text)]); }

  // Meet

  tapLetter(i) {
    const { letters, text } = this.word;
    if (this.screen !== "meet" || !(i in letters)) return;
    const wasComplete = this.tapped.size === letters.length;
    this.tapped.add(i);
    const completes = !wasComplete && this.tapped.size === letters.length;
    this.speak([clips.letter(letters[i]), ...(completes ? [clips.word(text)] : [])]);
    this.changed();
  }

  // Find

  choose(choice) {
    if (this.screen !== "find" || this.foundIt) return;
    const { text } = this.word;
    if (choice === text) {
      this.foundIt = true;
      this.speak([clips.chime, clips.word(text)]);
      this.#soon(1500, () => this.#startBuild());
    } else {
      if (!this.wrongChoices.includes(choice)) this.wrongChoices.push(choice);
      this.#wiggle(choice);
      this.#madeMistake = true;
      const { mixups, due } = this.progress;
      const counts = (mixups[text] ??= {});
      counts[choice] = (counts[choice] ?? 0) + 1;
      due[text] = this.today() + 1;
      this.save(this.progress);
      this.speak([clips.says, clips.word(choice), clips.find, clips.word(text)]);
    }
    this.changed();
  }

  // Build

  #startBuild() {
    this.#go("build");
    const { letters, text } = this.word;
    const all = [...letters, ...this.#decoys(this.word)].map((letter, id) => ({ id, letter }));
    // Never hand over the word already in order.
    do this.tiles = this.#shuffled(all);
    while (letters.every((letter, i) => this.tiles[i].letter === letter));
    this.speak([clips.build, clips.word(text)]);
    this.changed();
  }

  /** Letters that aren't in the word. Half come from the words it is easily mixed up with. */
  #decoys({ text, letters, distractors }) {
    // A small L looks like the word "I".
    const inWord = new Set([...text.toLowerCase(), ...(text === "I" ? "l" : "")]);
    const count = tileCount(letters.length) - letters.length;
    const fits = (list) => this.#shuffled([...new Set(list)].filter((l) => !inWord.has(l)));
    const similar = fits([...distractors.join("").toLowerCase()]).slice(0, Math.ceil(count / 2));
    return [...similar, ...fits(alphabet).filter((l) => !similar.includes(l))].slice(0, count);
  }

  /** Back to the word for another look. The spelling starts over after it. */
  lookAgain() {
    const { letters, text } = this.word;
    if (this.screen !== "build" || this.placed.length === letters.length) return;
    this.#go("meet");
    this.lookingBack = true;
    this.speak([clips.word(text), clips.sentence(text)]);
    this.changed();
  }

  tapTile(tile) {
    const { letters, text } = this.word;
    if (this.screen !== "build" || this.wrongLetter || this.placed.length >= letters.length || this.placed.includes(tile.id)) return;
    if (tile.letter !== letters[this.placed.length]) {
      this.#wiggle(`tile${tile.id}`);
      this.wrongLetter = tile.letter;
      this.speak([clips.miss, clips.picked, clips.letter(tile.letter)]);
      this.#soon(restAfterMistake, () => {
        this.wrongLetter = null;
        this.wiggling = "";
        this.changed();
      });
    } else {
      this.placed.push(tile.id);
      this.wiggling = "";
      if (this.placed.length === letters.length) {
        this.speak([clips.note(this.placed.length), clips.word(text)]);
        this.#soon(1400, () => this.#lightUp());
      } else {
        this.ring(clips.note(this.placed.length));
      }
    }
    this.changed();
  }

  #wiggle(what) {
    this.wiggling = what;
    this.wiggleCount += 1;
  }

  /** Runs a step after a pause, unless the child has moved on by then. */
  #soon(ms, action) {
    const step = this.#step;
    this.later(ms, () => { if (this.#step === step) action(); });
  }

  // Light it up

  #lightUp() {
    this.#newlyLit = !this.isLit(this.word);
    this.#lastWasReview = !this.#newlyLit;
    this.#finish(this.word.text);
    this.praise = this.#shuffled(praises.map((_, i) => i).filter((i) => i !== this.praise))[0];
    this.#go("lit");
    this.speak([clips.celebrate, clips.praise(this.praise), clips.word(this.word.text)]);
    this.changed();
  }

  #finish(text) {
    const p = this.progress, today = this.today();
    p.lit[text] ??= today;
    if (!this.#madeMistake && (p.due[text] ?? Infinity) <= today) {
      delete p.mixups[text];
      delete p.due[text];
    }
    this.save(p);
  }

  // Grown-ups

  openGate() {
    const pick = (low, high) => low + Math.floor(this.random() * (high - low + 1));
    const a = pick(6, 9), b = pick(4, 9);
    this.sum = { a, b, choices: this.#shuffled([a * b, a * b - a, a * b + a]) };
    this.#go("gate");
    this.changed();
  }

  answer(value) {
    if (this.screen !== "gate") return;
    if (value !== this.sum.a * this.sum.b) return this.home();
    this.#go("parents");
    this.changed();
  }

  /** Puts out every lantern and forgets the mix-ups. There is no way back, so ask first. */
  resetProgress() {
    this.progress = makeProgress({ musicOn: this.progress.musicOn });
    this.save(this.progress);
    this.tree = 0;
    this.#newlyLit = this.#lastWasReview = false;
    this.changed();
  }

  setMusic(on) {
    this.progress.musicOn = on;
    this.save(this.progress);
    this.changed();
  }

  /** Clips in the order they will be wanted: the next words, then practice, then the rest. */
  get clipsByUrgency() {
    const { chime, celebrate, miss, find, build, says, picked, treeLit, allLit } = clips;
    const notes = Array.from({ length: noteCount }, (_, i) => clips.note(i + 1));
    const shared = [...notes, miss, chime, celebrate, find, build, says, picked, ...praises.map((_, i) => clips.praise(i)), treeLit];
    const fresh = words.filter((w) => !this.isLit(w)), lit = words.filter((w) => this.isLit(w));
    const inOrder = [...fresh.slice(0, 10), ...this.reviews, ...lit, ...fresh.slice(10)];
    // Heard once every ten words, so they come last.
    const levels = Array.from({ length: treeCount - 1 }, (_, i) => clips.level(i + 2));
    const [first, ...others] = inOrder.map(neededFor);
    return [...new Set([...shared, ...first, ...alphabet.map(clips.letter), ...others.flat(), ...levels, allLit])];
  }

  #shuffled(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}
