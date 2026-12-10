// Commercial-grade Procedural Arcade Web Audio Engine + Web Speech API TTS
// Features: Master Compressor, Warm Waveshaper Distortion, Layered Impact SFX
// (Sub-punch + Noise Slap + Pentatonic Bell), Whoosh Sweeps, Multi-Track 16-Step Fighting BGM

class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private distCurve: Float32Array<ArrayBuffer> | null = null;

  private muted = false;
  private bgmEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: 'menu' | 'battle' | 'off' = 'off';
  private englishVoice: SpeechSynthesisVoice | null = null;
  private ttsChecked = false;

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      // Master bus: Gain -> DynamicsCompressor -> Destination (thick punchy arcade loudness)
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.14;

      const master = this.ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp).connect(this.ctx.destination);
      this.masterGain = master;

      // Pre-generate 1.2s white noise buffer for punches, whooshes, snares & explosions
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      const nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = nb.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = nb;

      // Warm soft-clipping tanh distortion curve for heavy impact punch
      const curve = new Float32Array(new ArrayBuffer(256 * 4));
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = Math.tanh(x * 3.2);
      }
      this.distCurve = curve;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.masterGain ? { ctx: this.ctx, out: this.masterGain } : null;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (!enabled) this.stopBgm();
  }

  /** Crisp mechanical tactile UI click */
  public playClick(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.032);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Fast anime attack whoosh / projectile launch */
  public playWhoosh(highPitch = false): void {
    const audio = this.ensureContext();
    if (!audio || !this.noiseBuffer) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(highPitch ? 3600 : 2200, now);
    filter.frequency.exponentialRampToValueAtTime(highPitch ? 650 : 320, now + 0.16);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    src.connect(filter).connect(gain).connect(out);
    src.start(now);
    src.stop(now + 0.2);
  }

  /** Layered arcade hit: distorted sub-kick + crisp slap transient + rising pentatonic chime */
  public playHit(combo = 1): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    this.playWhoosh(combo >= 3);

    // Layer 1: Distorted sub-bass impact thump (slight 35ms delay for projectile arrival)
    const tHit = now + 0.035;
    const kick = ctx.createOscillator();
    const shaper = ctx.createWaveShaper();
    if (this.distCurve) shaper.curve = this.distCurve;
    const kGain = ctx.createGain();
    kick.type = 'sine';
    kick.frequency.setValueAtTime(195, tHit);
    kick.frequency.exponentialRampToValueAtTime(38, tHit + 0.15);
    kGain.gain.setValueAtTime(0.45, tHit);
    kGain.gain.exponentialRampToValueAtTime(0.001, tHit + 0.19);
    kick.connect(shaper).connect(kGain).connect(out);
    kick.start(tHit);
    kick.stop(tHit + 0.21);

    // Layer 2: Crisp punch slap crack (filtered noise transient)
    if (this.noiseBuffer) {
      const slap = ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1900, tHit);
      hp.Q.value = 1.4;
      const sGain = ctx.createGain();
      sGain.gain.setValueAtTime(0.32, tHit);
      sGain.gain.exponentialRampToValueAtTime(0.001, tHit + 0.065);
      slap.connect(hp).connect(sGain).connect(out);
      slap.start(tHit);
      slap.stop(tHit + 0.08);
    }

    // Layer 3: Musical pentatonic combo confirmation chime (C5 D5 E5 G5 A5 C6 D6 E6)
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const root = scale[Math.min(Math.max(0, combo - 1), scale.length - 1)];
    const fifth = root * 1.498;

    [root, fifth].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(i === 0 ? 0.18 : 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  /** Clean, non-grating miss thud (two descending muted notes) */
  public playMiss(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [233.08, 174.61].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 650;
      const g = ctx.createGain();
      const t = now + i * 0.095;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.88, t + 0.12);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(lp).connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  /** Metallic shield clang + crystalline shimmer */
  public playGuard(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [620, 935, 1480, 2140].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.015);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.84, now + 0.32);
      g.gain.setValueAtTime(0.16 / (i * 0.4 + 1), now + i * 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g).connect(out);
      osc.start(now + i * 0.015);
      osc.stop(now + 0.38);
    });
  }

  /** Cinematic anime Ultimate: rising charge -> hit-stop beat -> massive sub boom + heroic supersaw chord */
  public playSuper(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Phase 1: Power-up rising sweep (0.00s -> 0.22s)
    const riser = ctx.createOscillator();
    const rGain = ctx.createGain();
    riser.type = 'sawtooth';
    riser.frequency.setValueAtTime(220, now);
    riser.frequency.exponentialRampToValueAtTime(1320, now + 0.22);
    rGain.gain.setValueAtTime(0.04, now);
    rGain.gain.linearRampToValueAtTime(0.22, now + 0.2);
    rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    riser.connect(rGain).connect(out);
    riser.start(now);
    riser.stop(now + 0.25);

    // Phase 2: Massive distorted sub-drop explosion at 0.25s
    const tBoom = now + 0.25;
    const sub = ctx.createOscillator();
    const shaper = ctx.createWaveShaper();
    if (this.distCurve) shaper.curve = this.distCurve;
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, tBoom);
    sub.frequency.exponentialRampToValueAtTime(28, tBoom + 0.46);
    subGain.gain.setValueAtTime(0.62, tBoom);
    subGain.gain.exponentialRampToValueAtTime(0.001, tBoom + 0.54);
    sub.connect(shaper).connect(subGain).connect(out);
    sub.start(tBoom);
    sub.stop(tBoom + 0.56);

    // Wide shockwave explosion roar
    if (this.noiseBuffer) {
      const blast = ctx.createBufferSource();
      blast.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3400, tBoom);
      lp.frequency.exponentialRampToValueAtTime(240, tBoom + 0.52);
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.42, tBoom);
      bGain.gain.exponentialRampToValueAtTime(0.001, tBoom + 0.55);
      blast.connect(lp).connect(bGain).connect(out);
      blast.start(tBoom);
      blast.stop(tBoom + 0.58);
    }

    // Heroic detuned brass/supersaw power chord
    [261.63, 392.0, 523.25, 659.25].forEach((freq) => {
      [-6, 6].forEach((detune) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2800, tBoom);
        lp.frequency.exponentialRampToValueAtTime(700, tBoom + 0.65);
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, tBoom);
        osc.detune.value = detune;
        g.gain.setValueAtTime(0.065, tBoom);
        g.gain.exponentialRampToValueAtTime(0.001, tBoom + 0.68);
        osc.connect(lp).connect(g).connect(out);
        osc.start(tBoom);
        osc.stop(tBoom + 0.7);
      });
    });
  }

  /** Crystalline frost shatter + icy shimmer */
  public playFreeze(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [1567.98, 2093.0, 2637.02, 3135.96].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.032;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  /** Sparkling upward harp arpeggio */
  public playHeal(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Heavy KO slam + triumphant brass fanfare */
  public playKo(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Deep dramatic KO impact boom
    const boom = ctx.createOscillator();
    const bGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(120, now);
    boom.frequency.exponentialRampToValueAtTime(26, now + 0.55);
    bGain.gain.setValueAtTime(0.55, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    boom.connect(bGain).connect(out);
    boom.start(now);
    boom.stop(now + 0.65);

    // Heroic victory fanfare (C5 - E5 - G5 - C6)
    const fanfare = [
      { f: 523.25, t: 0.14, d: 0.16 },
      { f: 659.25, t: 0.28, d: 0.16 },
      { f: 783.99, t: 0.42, d: 0.16 },
      { f: 1046.5, t: 0.56, d: 0.55 },
    ];
    fanfare.forEach(({ f, t, d }) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + t);
      g.gain.setValueAtTime(0.13, now + t);
      g.gain.exponentialRampToValueAtTime(0.001, now + t + d);
      osc.connect(lp).connect(g).connect(out);
      osc.start(now + t);
      osc.stop(now + t + d + 0.03);
    });
  }

  /** Driving 16-step multi-track arcade battle BGM (kick + hi-hat + snare + octave bass + synth riff) */
  public startBgm(mode: 'menu' | 'battle'): void {
    if (this.muted || !this.bgmEnabled) return;
    if (this.bgmMode === mode && this.bgmTimer !== null) return;
    this.stopBgm();
    this.bgmMode = mode;
    this.bgmStep = 0;

    const bpm = mode === 'battle' ? 136 : 104;
    const stepMs = (60 / bpm / 4) * 1000; // crisp 16th-note resolution

    // 16-step D-minor energetic arcade bass & melody
    const bassLine = [
      73.42, 0, 146.83, 73.42, 87.31, 0, 146.83, 73.42,
      65.41, 0, 130.81, 65.41, 82.41, 0, 98.0, 110.0,
    ];
    const leadRiff = [
      587.33, 0, 0, 698.46, 0, 659.25, 587.33, 0,
      523.25, 0, 587.33, 0, 659.25, 0, 783.99, 0,
    ];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled) return;
      const audio = this.ensureContext();
      if (!audio || audio.ctx.state !== 'running') return;
      const { ctx, out } = audio;
      const now = ctx.currentTime;
      const step = this.bgmStep % 16;

      if (mode === 'battle') {
        // 1. Punchy 4-on-the-floor / syncopated Kick
        if (step === 0 || step === 4 || step === 8 || step === 10 || step === 12) {
          const k = ctx.createOscillator();
          const kg = ctx.createGain();
          k.type = 'sine';
          k.frequency.setValueAtTime(125, now);
          k.frequency.exponentialRampToValueAtTime(38, now + 0.08);
          kg.gain.setValueAtTime(0.11, now);
          kg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
          k.connect(kg).connect(out);
          k.start(now);
          k.stop(now + 0.11);
        }

        // 2. Snare on beats 2 & 4 (steps 4 & 12)
        if ((step === 4 || step === 12) && this.noiseBuffer) {
          const sn = ctx.createBufferSource();
          sn.buffer = this.noiseBuffer;
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 1200;
          const sg = ctx.createGain();
          sg.gain.setValueAtTime(0.055, now);
          sg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
          sn.connect(hp).connect(sg).connect(out);
          sn.start(now);
          sn.stop(now + 0.08);
        }

        // 3. Crisp closed hi-hat on off-beats
        if (step % 2 === 1 && this.noiseBuffer) {
          const hh = ctx.createBufferSource();
          hh.buffer = this.noiseBuffer;
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 6500;
          const hg = ctx.createGain();
          hg.gain.setValueAtTime(0.022, now);
          hg.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
          hh.connect(hp).connect(hg).connect(out);
          hh.start(now);
          hh.stop(now + 0.035);
        }

        // 4. Driving filtered synth bass
        const bf = bassLine[step];
        if (bf > 0) {
          const b = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(520, now);
          lp.frequency.exponentialRampToValueAtTime(180, now + 0.11);
          const bg = ctx.createGain();
          b.type = 'sawtooth';
          b.frequency.setValueAtTime(bf, now);
          bg.gain.setValueAtTime(0.065, now);
          bg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          b.connect(lp).connect(bg).connect(out);
          b.start(now);
          b.stop(now + 0.13);
        }

        // 5. Energetic lead synth pluck (every second bar adds variety)
        const lf = leadRiff[step];
        if (lf > 0 && Math.floor(this.bgmStep / 16) % 2 === 0) {
          const l = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 1800;
          const lg = ctx.createGain();
          l.type = 'triangle';
          l.frequency.setValueAtTime(lf, now);
          lg.gain.setValueAtTime(0.035, now);
          lg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
          l.connect(lp).connect(lg).connect(out);
          l.start(now);
          l.stop(now + 0.14);
        }
      }

      this.bgmStep += 1;
    }, stepMs);
  }

  public stopBgm(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.bgmMode = 'off';
  }

  // ==================== Web Speech API TTS ====================
  private findEnglishVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) return null;
    this.ttsChecked = true;
    const preferred =
      voices.find(
        (v) =>
          /^en-US/i.test(v.lang) &&
          /Google|Natural|Zira|Aria|Samantha/i.test(v.name),
      ) ||
      voices.find((v) => /^en-US/i.test(v.lang)) ||
      voices.find((v) => /^en-GB/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null;
    this.englishVoice = preferred;
    return preferred;
  }

  public hasTtsSupport(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public hasEnglishVoice(): boolean {
    if (!this.hasTtsSupport()) return false;
    if (!this.ttsChecked || !this.englishVoice) {
      this.findEnglishVoice();
    }
    return (
      Boolean(this.englishVoice) ||
      window.speechSynthesis.getVoices().length === 0
    );
  }

  public speakWord(word: string): void {
    if (this.muted || !this.hasTtsSupport()) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(word);
      utter.lang = 'en-US';
      utter.rate = 0.92;
      utter.pitch = 1.0;
      const voice = this.englishVoice ?? this.findEnglishVoice();
      if (voice) utter.voice = voice;
      synth.speak(utter);
    } catch {
      // Ignore synthesis errors on restricted browsers
    }
  }
}

export const audioEngine = new AudioEngine();
