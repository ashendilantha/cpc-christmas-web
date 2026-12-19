// Warm Web Audio API synthesizer for cozy vintage Christmas radio playback
// Supports Start/Play, Pause, Stop, Next Song, and live Volume control (0..1).

export interface ChristmasSong {
  id: string;
  title: string;
  bpm: number;
  // [noteName or 'R' for rest, durationInBeats]
  notes: [string, number][];
}

const NOTE_FREQ: Record<string, number> = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  'F#4': 369.99,
  G4: 392.0,
  A4: 440.0,
  'Bb4': 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

export const CHRISTMAS_SONGS: ChristmasSong[] = [
  {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    bpm: 152,
    notes: [
      ['E5', 1], ['E5', 1], ['E5', 2],
      ['E5', 1], ['E5', 1], ['E5', 2],
      ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
      ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
      ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
      ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
      ['E5', 1], ['E5', 1], ['E5', 2],
      ['E5', 1], ['E5', 1], ['E5', 2],
      ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
      ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
      ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
      ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4],
    ],
  },
  {
    id: 'we-wish',
    title: 'We Wish You a Merry Christmas',
    bpm: 138,
    notes: [
      ['D4', 1], ['G4', 1], ['G4', 0.5], ['A4', 0.5], ['G4', 0.5], ['F#4', 0.5],
      ['E4', 1], ['E4', 1], ['E4', 1],
      ['A4', 1], ['A4', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5],
      ['F#4', 1], ['D4', 1], ['D4', 1],
      ['B4', 1], ['B4', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5],
      ['G4', 1], ['E4', 1], ['D4', 0.5], ['D4', 0.5],
      ['E4', 1], ['A4', 1], ['F#4', 1], ['G4', 3],
      ['D4', 1], ['G4', 1], ['G4', 1], ['G4', 1], ['F#4', 2],
      ['F#4', 1], ['G4', 1], ['F#4', 1], ['E4', 1], ['D4', 2],
      ['A4', 1], ['B4', 1], ['A4', 1], ['G4', 1], ['D5', 1], ['D4', 1], ['D4', 0.5], ['D4', 0.5],
      ['E4', 1], ['A4', 1], ['F#4', 1], ['G4', 3],
    ],
  },
  {
    id: 'silent-night',
    title: 'Silent Night',
    bpm: 96,
    notes: [
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['D5', 2], ['D5', 1], ['B4', 3],
      ['C5', 2], ['C5', 1], ['G4', 3],
      ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', 0.5], ['B4', 1],
      ['C5', 3], ['E5', 3],
      ['C5', 1.5], ['G4', 0.5], ['E4', 1], ['G4', 1.5], ['F4', 0.5], ['D4', 1], ['C4', 4],
    ],
  },
  {
    id: 'deck-the-halls',
    title: 'Deck the Halls',
    bpm: 146,
    notes: [
      ['G5', 1.5], ['F5', 0.5], ['E5', 1], ['D5', 1],
      ['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1],
      ['D5', 0.5], ['E5', 0.5], ['F5', 0.5], ['D5', 0.5], ['E5', 1.5], ['D5', 0.5],
      ['C5', 1], ['B4', 1], ['C5', 2],
      ['G5', 1.5], ['F5', 0.5], ['E5', 1], ['D5', 1],
      ['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1],
      ['D5', 0.5], ['E5', 0.5], ['F5', 0.5], ['D5', 0.5], ['E5', 1.5], ['D5', 0.5],
      ['C5', 1], ['B4', 1], ['C5', 2],
      ['D5', 1.5], ['E5', 0.5], ['F5', 1], ['D5', 1],
      ['E5', 1.5], ['F5', 0.5], ['G5', 1], ['D5', 1],
      ['E5', 0.5], ['F5', 0.5], ['G5', 1], ['A4', 0.5], ['B4', 0.5], ['C5', 1],
      ['B4', 1], ['A4', 1], ['G4', 2],
    ],
  },
];

class ChristmasRadioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private songIndex = 0;
  private noteIndex = 0;
  private playing = false;
  private volume = 0.55;
  private onTrackChange?: (songIdx: number) => void;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.35;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setOnTrackChange(cb: (idx: number) => void) {
    this.onTrackChange = cb;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.35, this.ctx.currentTime, 0.04);
    }
  }

  public start(songIdx?: number) {
    this.ensureContext();
    if (typeof songIdx === 'number' && songIdx !== this.songIndex) {
      this.songIndex = ((songIdx % CHRISTMAS_SONGS.length) + CHRISTMAS_SONGS.length) % CHRISTMAS_SONGS.length;
      this.noteIndex = 0;
    }
    if (this.playing) return;
    this.playing = true;
    this.scheduleNext();
  }

  public pause() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public stop() {
    this.pause();
    this.noteIndex = 0;
  }

  public nextSong(): number {
    this.pause();
    this.songIndex = (this.songIndex + 1) % CHRISTMAS_SONGS.length;
    this.noteIndex = 0;
    this.onTrackChange?.(this.songIndex);
    this.start();
    return this.songIndex;
  }

  private playTone(freq: number, durationSec: number) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Warm vintage radio voice: triangle fundamental + soft sine octave harmonic
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.16;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, now);

    // Smooth cozy music-box / Rhodes envelope
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.85, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.28, now + Math.max(0.08, durationSec * 0.7));
    env.gain.exponentialRampToValueAtTime(0.001, now + durationSec + 0.08);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.1);
    osc2.stop(now + durationSec + 0.1);
  }

  private scheduleNext() {
    if (!this.playing) return;
    const song = CHRISTMAS_SONGS[this.songIndex];
    const [note, beats] = song.notes[this.noteIndex];
    const beatSec = 60 / song.bpm;
    const durSec = beats * beatSec;

    if (note !== 'R' && NOTE_FREQ[note]) {
      this.playTone(NOTE_FREQ[note], durSec * 0.92);
    }

    this.noteIndex += 1;
    if (this.noteIndex >= song.notes.length) {
      // Automatically advance to next Christmas song!
      this.noteIndex = 0;
      this.songIndex = (this.songIndex + 1) % CHRISTMAS_SONGS.length;
      this.onTrackChange?.(this.songIndex);
    }

    this.timerId = window.setTimeout(() => {
      this.scheduleNext();
    }, durSec * 1000);
  }
}

export const christmasRadio = new ChristmasRadioEngine();
