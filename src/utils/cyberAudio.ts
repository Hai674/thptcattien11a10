// Web Audio API Synthesizer for Cyber Audio Feedback
class CyberAudioController {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  get muted(): boolean {
    return !this.enabled;
  }

  set muted(value: boolean) {
    this.enabled = !value;
  }

  setMuted(muted: boolean): void {
    this.enabled = !muted;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number | null,
    duration: number,
    volume: number,
    delay: number = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, startFreq), now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(Math.max(0.001, volume), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {}
  }

  playHover(): void {
    if (!this.enabled) return;
    this.playTone('sine', 640, 780, 0.04, 0.02);
  }

  playClick(): void {
    if (!this.enabled) return;
    this.playTone('triangle', 800, 400, 0.05, 0.03);
  }

  playTick(): void {
    if (!this.enabled) return;
    this.playTone('sine', 580, 420, 0.028, 0.028);
  }

  playBounce(): void {
    if (!this.enabled) return;
    this.playTone('sine', 240, 520, 0.09, 0.045);
    this.playTone('sine', 420, 260, 0.08, 0.025, 0.05);
  }

  playExplosion(): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const duration = 0.42;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + duration);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + duration);

      this.playTone('sawtooth', 120, 35, 0.28, 0.06);
    } catch {}
  }

  playLaser(): void {
    if (!this.enabled) return;
    this.playTone('sawtooth', 1100, 180, 0.16, 0.035);
    this.playTone('sine', 1600, 320, 0.12, 0.025, 0.01);
  }

  playDice(): void {
    if (!this.enabled) return;
    const freqs = [320, 480, 390, 560, 440];
    freqs.forEach((f, i) => {
      this.playTone('triangle', f, f * 0.75, 0.04, 0.035, i * 0.055);
    });
  }

  playWin(): void {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone('triangle', freq, null, 0.24, 0.055, i * 0.085);
    });
    this.playTone('sine', 1046.5, null, 0.45, 0.045, 0.34);
  }

  playAccessGranted(): void {
    if (!this.enabled) return;
    [440, 554, 659].forEach((freq, i) => {
      this.playTone('sine', freq, null, 0.12, 0.035, i * 0.06);
    });
  }

  playFanfare(): void {
    if (!this.enabled) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playTone('triangle', freq, null, 0.22, 0.05, i * 0.08);
    });
  }

  // Âm thanh Discord Pop / Notification
  playDiscordPop(): void {
    if (!this.enabled) return;
    this.playTone('sine', 380, 760, 0.07, 0.06);
  }

  // Âm thanh Discord Call Connect / Voice Join
  playDiscordJoin(): void {
    if (!this.enabled) return;
    [440, 587.33].forEach((freq, i) => {
      this.playTone('sine', freq, null, 0.14, 0.05, i * 0.09);
    });
  }

  // Âm thanh Discord Mute Toggle
  playDiscordMute(): void {
    if (!this.enabled) return;
    [420, 310].forEach((freq, i) => {
      this.playTone('triangle', freq, null, 0.1, 0.04, i * 0.08);
    });
  }

  // Tiếng vịt quác quác vui nhộn
  playQuack(): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.05);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.15);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch {}
  }

  // Âm thanh tia sáng UFO Abduction Tractor Beam
  playUfoBeam(): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(750, now + 0.25);
      osc.frequency.linearRampToValueAtTime(350, now + 0.5);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.51);
    } catch {}
  }

  // Âm thanh nhịp tim hồi hộp (Heartbeat thump-thump)
  playHeartbeat(): void {
    if (!this.enabled) return;
    this.playTone('sine', 70, 35, 0.08, 0.09, 0);
    this.playTone('sine', 65, 30, 0.08, 0.08, 0.12);
  }

  // Âm thanh khóa mục tiêu đanh thép (TARGET LOCKED)
  playTargetLock(): void {
    if (!this.enabled) return;
    [880, 1174.66, 1760].forEach((freq, i) => {
      this.playTone('sawtooth', freq, null, 0.1, 0.06, i * 0.05);
    });
  }

  // Tiếng còi báo động khẩn cấp
  playSirenAlert(): void {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(500, now);
      osc.frequency.linearRampToValueAtTime(950, now + 0.18);
      osc.frequency.linearRampToValueAtTime(500, now + 0.36);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.37);
    } catch {}
  }
}

export const cyberAudio = new CyberAudioController();
