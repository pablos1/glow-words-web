// Plays Pip's voice and the night garden music. Every sound is a file in audio/, made ahead of time.
import { versions } from "./audio/versions.js";

const musicVolume = 0.22, duckedVolume = 0.07;
// The music file wraps an extra quarter second around both ends of its 48-second loop, so any
// 48-second stretch inside it repeats without a seam.
const loopStart = 0.125, loopLength = 48;
// Decoded sound takes far more memory than the files, so only the latest clips stay decoded.
const maxDecoded = 60;

/** The version changes with the recording, so a stored copy is never out of date. */
const url = (name) => `audio/${encodeURIComponent(name)}.mp3?${versions[name]}`;

export class Sound {
  #context;
  #musicGain;
  #music;
  #musicOn = false;
  #buffers = new Map(); // name → promise of an AudioBuffer, or of null if it could not load
  #playing = [];
  #turn = 0;

  /** Browsers only allow sound after a tap, so call this from every tap. */
  unlock() {
    if (!this.#context) {
      // Heard even with the iPhone's silent switch on, like the app.
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      this.#context = new (window.AudioContext ?? window.webkitAudioContext)();
      this.#musicGain = this.#context.createGain();
      this.#musicGain.gain.value = musicVolume;
      this.#musicGain.connect(this.#context.destination);
      if (this.#musicOn) this.#startMusic();
    }
    // Phone calls and other apps leave it "interrupted" on iPhones, not just "suspended".
    if (this.#context.state !== "running") this.#context.resume().catch(() => {});
  }

  rest() {
    this.#stopVoice();
    this.#context?.suspend().catch(() => {});
  }

  wake() {
    this.#context?.resume().catch(() => {});
  }

  /**
   * Gets every clip onto the device, so that the whole game works offline, and decodes the ones
   * wanted first. Call it after a tap has unlocked sound.
   */
  async prepare(names) {
    const waiting = names.entries();
    const work = async () => {
      for (const [i, name] of waiting) {
        if (i < maxDecoded / 2) await this.#load(name);
        else await fetch(url(name)).then((r) => r.arrayBuffer()).catch(() => {}); // the service worker keeps a copy
      }
    };
    await Promise.all([work(), work(), work(), work()]);
  }

  async say(names) {
    this.#stopVoice();
    const turn = this.#turn;
    if (!this.#context) return;
    const buffers = await Promise.all(names.map((n) => this.#load(n)));
    if (turn !== this.#turn) return; // something newer is being said
    this.#duck(true);
    let at = this.#context.currentTime + 0.02;
    names.forEach((name, i) => {
      if (!buffers[i]) return;
      const source = this.#context.createBufferSource();
      source.buffer = buffers[i];
      source.connect(this.#context.destination);
      source.start(at);
      this.#playing.push(source);
      // "Find the word" and the chimes run straight into the next clip. Other clips get a pause after them.
      at += buffers[i].duration + (/^(prompt|sound)\./.test(name) ? 0.06 : 0.35);
    });
    const last = this.#playing.at(-1);
    if (last) last.onended = () => { if (turn === this.#turn) this.#duck(false); };
    else this.#duck(false);
  }

  /** Plays one short sound at once, without interrupting Pip. */
  async ring(name) {
    if (!this.#context) return;
    const buffer = await this.#load(name);
    if (!buffer) return;
    const source = this.#context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.#context.destination);
    source.start();
  }

  setMusic(on) {
    if (on === this.#musicOn) return;
    this.#musicOn = on;
    if (on) this.#startMusic();
    else {
      this.#music?.stop();
      this.#music = null;
    }
  }

  async #startMusic() {
    if (!this.#context) return;
    const buffer = await this.#load("night-garden");
    if (!buffer || !this.#musicOn || this.#music) return;
    this.#music = this.#context.createBufferSource();
    Object.assign(this.#music, { buffer, loop: true, loopStart, loopEnd: loopStart + loopLength });
    this.#music.connect(this.#musicGain);
    this.#music.start(0, loopStart);
  }

  #stopVoice() {
    this.#turn += 1;
    for (const source of this.#playing) source.stop();
    this.#playing = [];
    this.#duck(false);
  }

  #duck(down) {
    if (!this.#context) return;
    this.#musicGain.gain.setTargetAtTime(down ? duckedVolume : musicVolume, this.#context.currentTime, 0.05);
  }

  #load(name) {
    if (!this.#buffers.has(name)) {
      this.#buffers.set(name, this.#fetch(name).catch((error) => {
        console.error(`Could not load ${name}:`, error);
        this.#buffers.delete(name); // try again next time
        return null;
      }));
    }
    const buffer = this.#buffers.get(name);
    // Move it to the end, then drop the one unused for longest.
    this.#buffers.delete(name);
    this.#buffers.set(name, buffer);
    if (this.#buffers.size > maxDecoded) this.#buffers.delete(this.#buffers.keys().next().value);
    return buffer;
  }

  async #fetch(name) {
    const response = await fetch(url(name));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return this.#context.decodeAudioData(await response.arrayBuffer());
  }
}
