'use strict';

// Generate only the requested sound. Musical phrases vary with each new session.
function synthesize(context, sound) {
  const rate = 24000;
  const noise = sound.group === 'noise';
  const buffer = context.createBuffer(2, (noise ? 19 : 68) * rate, rate);
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  const tau = Math.PI * 2;
  const id = sound.id;
  if (noise) {
    for (const channel of [left, right]) {
      let low = 0, mid = 0, high = 0;
      for (let i = 0; i < channel.length; i++) {
        const white = 2 * Math.random() - 1;
        low = .997 * low + .003 * white;
        mid = .96 * mid + .04 * white;
        high = .72 * high + .28 * white;
        if (id === 'white') channel[i] = .11 * white;
        if (id === 'brown') channel[i] = 4.3 * low;
        if (id === 'pink') channel[i] = 1.6 * low + .46 * mid + .12 * high + .04 * white;
        if (id === 'fan') channel[i] = 2.4 * low + .45 * mid + .035 * Math.sin(tau * 80 * i / rate);
      }
    }
    return buffer;
  }

  // Fundamental frequency, attack, decay, partials (frequency ratio and level).
  const instruments = {
    piano: [220, .035, 1.7, [[2.002,.36],[3.006,.13],[4.01,.06]]],
    guitar: [165, .018, 1.15, [[2,.57],[3,.29],[5,.15],[7,.05]]],
    box: [440, .024, 1.05, [[2.76,.17],[5.4,.04]]],
    harp: [220, .04, 1.4, [[2,.26],[3,.22],[4,.08]]],
    bowl: [220, .14, 3.8, [[2.52,.33],[4.04,.14],[1.007,.35]]],
    pad: [110, 1.8, 4.1, [[1.004,.65],[1.5,.24],[2,.13]]],
    flute: [330, .45, 1.5, [[2,.14],[3,.04]]],
    drone: [82.5, 2.3, 5.6, [[1.005,.44],[1.5,.35],[3,.09]]]
  };
  const [base, attack, decay, partials] = instruments[id];
  const steps = [0,3,5,7,10,12,15,12,10,7,5,3];
  let position = 0;
  for (let start = .02; start < buffer.duration; ) {
    const step = ['bowl','drone'].includes(id) ? 0 : steps[position];
    const frequency = base * 2 ** (step / 12);
    const pan = .28 * (Math.random() - .5);
    const first = Math.floor(start * rate);
    const length = Math.min(buffer.length - first, Math.floor(rate * (attack + 5 * decay)));
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const env = Math.min(1,t / attack) * Math.exp(-Math.max(0,t - attack) / decay);
      const phase = tau * frequency * t + (id === 'flute' ? .13 * Math.sin(27 * t) : 0);
      let val = Math.sin(phase);
      for (const [ratio, weight] of partials) val += weight * env * Math.sin(phase * ratio);
      const sample = .125 * env * val;
      left[first+i] += sample * (1 - pan);
      right[first+i] += sample * (1 + pan);
    }
    position = (position + (Math.random() < .6 ? 1 : 3)) % steps.length;
    const spacing = {bowl:10, drone:7, pad:5, flute:4, guitar:1.7, harp:1.2}[id] || 2.25;
    start += spacing * (Math.random() < .24 ? 1.5 : 1);
  }
  return buffer;
}

// The tail finishes on the sample immediately preceding loopStart.
function blendSeam(buffer) {
  const size = Math.floor(Math.min(buffer.sampleRate * 2, buffer.length / 10));
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const samples = buffer.getChannelData(ch);
    const end = samples.length - size;
    for (let i = 0; i < size; i++) {
      const p = i / size * Math.PI / 2;
      samples[end+i] = samples[end+i] * Math.cos(p) + samples[i] * Math.sin(p);
    }
  }
  return size / buffer.sampleRate;
}
