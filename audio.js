'use strict';

// Use the same envelope on both channels so a loud drop doesn't shift the stereo image.
// Measure before playback to ease down just before each peak, without lifting quiet gaps.
function softenPeaks(buffer) {
  const block = Math.round(buffer.sampleRate * .025);
  const frames = Math.ceil(buffer.length / block);
  const gains = new Float32Array(frames);
  const channels = Array.from({length:buffer.numberOfChannels}, (_, i) => buffer.getChannelData(i));
  for (let f = 0; f < frames; f++) {
    const start = f * block, end = Math.min(start + block, buffer.length);
    let energy = 0, peak = 0;
    for (const data of channels) {
      for (let i = start; i < end; i++) {
        energy += data[i] * data[i];
        peak = Math.max(peak, Math.abs(data[i]));
      }
    }
    const rms = Math.sqrt(energy / ((end-start) * channels.length));
    const excess = Math.max(1, rms / .09, peak / .39);
    gains[f] = excess ** -.78;
  }
  // 150 ms look-ahead and a slower release avoid a hard step between blocks.
  for (let f = frames-2; f >= 0; f--) gains[f] = Math.min(gains[f], gains[f+1] + .12);
  for (let f = 1; f < frames; f++) gains[f] = Math.min(gains[f], gains[f-1] + .024);
  for (let f = 0; f < frames; f++) {
    const from = Math.min(gains[f], gains[f-1] ?? 1);
    const to = Math.min(gains[f], gains[f+1] ?? 1);
    if (from === 1 && to === 1) continue;
    const start = f * block, end = Math.min(start + block, buffer.length);
    for (const data of channels) {
      for (let i = start; i < end; i++) data[i] *= from + (to-from) * (i-start) / block;
    }
  }
}

// Open on an audible gesture, rather than a long gap between events.
// Other recordings can start anywhere in the first part of the loop.
const opening = {pages:3, cat:4, swell:0, boat:3, birds:3, metro:1, chimes:4, pencil:9};
const placement = {pages:-.21, pencil:.24, clock:.16, boat:-.16, birds:.14, bamboo:-.18,
  fire:.19, chimes:-.22, cloth:-.14, vinyl:.13, frogs:.2, wind:-.11, window:.15};

// Give quiet signals 12 dB of gain. Round peaks above 0.5 towards 0.9
// so loud personal files and overlapping tracks still have headroom.
function speakerCurve() {
  const curve = new Float32Array(4097);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / 2048 - 1) * 4;
    const excess = Math.abs(x) - .5;
    curve[i] = excess <= 0 ? x : Math.sign(x) * (.5 + .4 * Math.tanh(excess / .4));
  }
  return curve;
}

class Mixer {
  constructor(onState, onFailure) {
    this.onState = onState;
    this.onFailure = onFailure;
    this.tracks = new Map();
    this.active = false;
    this.softness = 65;
    this.speakerBoost = false;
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
    this.treble = ctx.createBiquadFilter();
    this.treble.type = 'highshelf';
    this.treble.frequency.value = 1600;
    this.treble.gain.value = -this.softness * .14;
    this.normal = ctx.createGain();
    this.bus.connect(this.treble).connect(this.normal).connect(this.master).connect(this.fade);
    if (this.speakerBoost) this.setSpeakerBoost(true);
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

  setSpeakerBoost(enabled) {
    this.speakerBoost = enabled;
    if (!this.ctx) return;
    const ctx = this.ctx;
    if (enabled && !this.speaker) {
      // Leave the ordinary path untouched. Create the extra nodes on first use.
      const bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf';
      bass.frequency.value = 135;
      bass.gain.value = -4;
      const mids = ctx.createBiquadFilter();
      mids.type = 'peaking';
      mids.frequency.value = 950;
      mids.Q.value = .7;
      mids.gain.value = 3;
      const boost = ctx.createWaveShaper();
      boost.curve = speakerCurve();
      this.speaker = ctx.createGain();
      this.speaker.gain.value = 0;
      this.treble.connect(bass).connect(mids).connect(boost).connect(this.speaker).connect(this.master);
    }
    if (!this.speaker) return;
    // Both paths share the master slider and sleep fade. Ease in slowly,
    // but return to the usual level promptly when the output changes.
    const now = ctx.currentTime;
    const end = now + (enabled ? 1.4 : .08);
    const crossfade = (gain, target) => {
      const current = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(current, now);
      gain.linearRampToValueAtTime(target, end);
    };
    crossfade(this.normal.gain, enabled ? 0 : 1);
    crossfade(this.speaker.gain, enabled ? 1 : 0);
  }

  setSoftness(value) {
    this.softness = value;
    if (this.treble) this.treble.gain.setTargetAtTime(-value * .14, this.ctx.currentTime, .18);
  }

  schedule(seconds, sleep, start = false) {
    const now = this.ctx.currentTime;
    const gain = this.fade.gain;
    const current = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(start ? 0 : current, now);
    const ramp = Math.min(start ? (sleep ? 8 : 3) : .6, seconds == null ? Infinity : seconds / 4);
    const tail = sleep ? 120 : 30;
    const target = seconds == null ? 1 : Math.min(1, (seconds - ramp) / tail);
    gain.linearRampToValueAtTime(Math.max(0, target), now + ramp);
    if (seconds != null) {
      if (seconds > tail + ramp) gain.setValueAtTime(1, now + seconds - tail);
      gain.linearRampToValueAtTime(0, now + seconds);
    }
  }

  async generate(sound, signal) {
    if (sound.group !== 'music' || typeof Worker === 'undefined') return synthesize(this.ctx, sound);
    let worker;
    try {
      worker = new Worker('synth-worker.js?rev=phone-speaker');
      const result = await new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => resolve(null), {once:true});
        worker.onmessage = event => resolve(event.data);
        worker.onerror = reject;
        worker.postMessage(sound);
      });
      if (!result) return;
      const {pcm, sampleRate} = result;
      const buffer = this.ctx.createBuffer(pcm.length, pcm[0].length, sampleRate);
      pcm.forEach((channel, i) => buffer.copyToChannel(channel, i));
      return buffer;
    } catch {
      if (!signal.aborted) return synthesize(this.ctx, sound);
    } finally {
      worker?.terminate();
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
      buffer = await this.generate(sound, track.abort.signal);
    }
    if (track.abort.signal.aborted) return;
    softenPeaks(buffer);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = blendSeam(buffer);
    track.source = source;
    track.gain = this.ctx.createGain();
    track.gain.gain.value = 0;
    if (placement[sound.id] && this.ctx.createStereoPanner) {
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = placement[sound.id];
      source.connect(pan).connect(track.gain);
    } else source.connect(track.gain);
    track.gain.connect(this.bus);
    this.volume(track, .65);
    const offset = opening[sound.id] ?? Math.random() * buffer.duration * .6;
    source.start(0, sound.file && offset < buffer.duration ? offset : 0);
    this.onState('ready', sound.id);
  }

  volume(track, smoothing = .15) {
    track.gain.gain.setTargetAtTime(track.level * .006, this.ctx.currentTime, smoothing);
  }

  transition(sounds, levels) {
    const transition = this.transitionId = Symbol();
    const outgoing = [];
    for (const [id, track] of this.tracks) {
      if (levels[id]) continue;
      if (track.source) outgoing.push([id, track]);
      else this.release(id, track);
    }

    // Start all downloads together. A quiet detail may arrive well before the
    // main ambience, so wait for the loudest layer before fading the old scene.
    const incoming = sounds.filter(s => levels[s.id] > 0)
      .sort((a,b) => levels[b.id] - levels[a.id]);
    const [lead] = incoming;
    const [ready] = incoming.map(sound => this.set(sound, levels[sound.id], .65));
    const releaseOld = () => {
      if (this.transitionId !== transition) return;
      for (const [id, track] of outgoing) {
        if (!levels[id] && this.tracks.get(id) === track) this.release(id, track, .85);
      }
    };
    if (ready && !this.tracks.get(lead.id)?.source) ready.then(releaseOld);
    else releaseOld();
  }

  set(sound, level, smoothing) {
    const id = sound.id;
    const track = this.tracks.get(id);
    if (level === 0) {
      if (track) this.release(id, track);
      return;
    }
    if (track) {
      track.level = level;
      if (track.gain) this.volume(track, smoothing);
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

  release(id, track, smoothing = .08) {
    this.tracks.delete(id);
    track.abort.abort();
    if (track.source) {
      const now = this.ctx.currentTime;
      track.gain.gain.setTargetAtTime(0, now, smoothing);
      track.source.stop(now + smoothing * 6);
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
