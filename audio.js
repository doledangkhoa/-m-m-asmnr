'use strict';

class Mixer {
  constructor(onState, onFailure) {
    this.onState = onState;
    this.onFailure = onFailure;
    this.tracks = new Map();
    this.active = false;
  }

  setup() {
    if (this.ctx) return;
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.decoder = new OfflineAudioContext(2, 1, 24000);
    this.bus = ctx.createDynamicsCompressor();
    this.bus.threshold.value = -17;
    this.bus.ratio.value = 6;
    this.master = ctx.createGain();
    this.fade = ctx.createGain();
    this.fade.gain.value = 0;
    this.bus.connect(this.master).connect(this.fade);
    // Let the platform manage the actual mix as media, including lock-screen controls.
    try {
      if ('audioSession' in navigator) navigator.audioSession.type = 'playback';
    } catch {}
    if (ctx.createMediaStreamDestination && 'srcObject' in HTMLMediaElement.prototype) {
      try {
        this.stream = ctx.createMediaStreamDestination();
        this.output = new Audio();
        this.output.srcObject = this.stream.stream;
        this.fade.connect(this.stream);
      } catch { this.directOutput(); }
    } else this.directOutput();
    ctx.onstatechange = () => {
      if (this.active && ctx.state !== 'running') this.onState('interrupted');
    };
  }

  directOutput() {
    this.fade.disconnect();
    this.output = null;
    this.fade.connect(this.ctx.destination);
  }

  async start(volume) {
    this.setup();
    this.active = true;
    const now = this.ctx.currentTime;
    this.fade.gain.cancelScheduledValues(now);
    this.fade.gain.setValueAtTime(0, now);
    this.master.gain.value = volume / 100;
    const wake = this.ctx.resume();
    const sink = this.output?.play().catch(() => this.directOutput());
    await Promise.all([wake, sink, this.file?.audio.play()]);
  }

  setMaster(volume) {
    if (this.master) this.master.gain.setTargetAtTime(volume / 100, this.ctx.currentTime, .08);
  }

  schedule(seconds, sleep, start = false) {
    const now = this.ctx.currentTime;
    const gain = this.fade.gain;
    const current = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(start ? 0 : current, now);
    const ramp = Math.min(start && sleep ? 8 : .6, seconds == null ? Infinity : seconds / 4);
    const tail = sleep ? 120 : 30;
    const target = seconds == null ? 1 : Math.min(1, (seconds - ramp) / tail);
    gain.linearRampToValueAtTime(Math.max(0, target), now + ramp);
    if (seconds != null) {
      if (seconds > tail + ramp) gain.setValueAtTime(1, now + seconds - tail);
      gain.linearRampToValueAtTime(0, now + seconds);
    }
  }

  async load(sound, track) {
    let buffer;
    if (sound.file) {
      const timeout = setTimeout(() => track.abort.abort(), 30000);
      try {
        const response = await fetch(sound.file, {signal: track.abort.signal});
        if (!response.ok) throw Error('Download failed');
        buffer = await this.decoder.decodeAudioData(await response.arrayBuffer());
        if (track.abort.signal.aborted) throw Error('Download cancelled');
      } finally { clearTimeout(timeout); }
    } else {
      buffer = synthesize(this.ctx, sound);
    }
    if (track.abort.signal.aborted) return;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = blendSeam(buffer);
    track.source = source;
    track.gain = this.ctx.createGain();
    track.gain.gain.value = 0;
    source.connect(track.gain).connect(this.bus);
    this.volume(track);
    source.start(0, sound.file ? Math.random() * buffer.duration * .6 : 0);
    this.onState('ready', sound.id);
  }

  volume(track) {
    track.gain.gain.setTargetAtTime(track.level * .006, this.ctx.currentTime, .12);
  }

  set(sound, level) {
    const id = sound.id;
    const track = this.tracks.get(id);
    if (level === 0) {
      if (track) this.release(id, track);
      return;
    }
    if (track) {
      track.level = level;
      if (track.gain) this.volume(track);
      return track.ready;
    }
    if (!this.active) return;
    const next = {level, abort: new AbortController()};
    this.tracks.set(id, next);
    this.onState('loading', id);
    next.ready = this.load(sound, next).catch(() => {
      if (this.tracks.get(id) !== next) return;
      this.release(id, next);
      this.onFailure(id);
    });
    return next.ready;
  }

  release(id, track) {
    this.tracks.delete(id);
    track.abort.abort();
    if (track.source) {
      const now = this.ctx.currentTime;
      track.gain.gain.setTargetAtTime(0, now, .045);
      track.source.stop(now + .25);
      track.source.onended = () => track.gain.disconnect();
    }
    this.onState('idle', id);
  }

  attach(file, volume) {
    this.setup();
    this.detach();
    const url = URL.createObjectURL(file);
    const audio = new Audio(url);
    audio.loop = true;
    const source = this.ctx.createMediaElementSource(audio);
    const gain = this.ctx.createGain();
    gain.gain.value = volume * .005;
    source.connect(gain).connect(this.bus);
    this.file = {url, audio, source, gain};
    audio.onerror = () => {
      if (this.file?.audio === audio) this.onFailure('file');
    };
    if (this.active) audio.play().catch(() => audio.onerror?.());
    else this.ctx.suspend().catch(() => {});
  }

  detach() {
    if (!this.file) return;
    const {audio, source, gain, url} = this.file;
    this.file = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    source.disconnect();
    gain.disconnect();
    URL.revokeObjectURL(url);
  }

  pause(clear = false) {
    this.active = false;
    if (!this.ctx) return;
    this.file?.audio.pause();
    this.output?.pause();
    if (clear) for (const [id, track] of this.tracks) this.release(id, track);
    this.ctx.suspend().catch(() => {});
  }
}
