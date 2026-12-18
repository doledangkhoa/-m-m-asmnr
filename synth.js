'use strict';

// A short pick excitation circulates through a lossy string. The fractional
// delay corrects for the half-sample delay of the two-point average.
function pluck(frequency, rate, harp) {
  const period = rate / frequency - .5;
  const delay = Math.floor(period);
  const fraction = period - delay;
  const line = new Float32Array(delay + 1);
  const loss = Math.exp(-1 / (frequency * (harp ? 2.6 : 1.45)));
  const pick = harp ? .33 : .19;
  let sum = 0;
  for (let i = 0; i < line.length; i++) {
    const x = i / line.length;
    line[i] = Math.min(x/pick, (1-x)/(1-pick)) + .08 * (Math.random()-.5);
    sum += line[i];
  }
  for (let i = 0; i < line.length; i++) line[i] = 2 * (line[i]-sum/line.length);
  let head = 0, last = line.at(-1);
  return () => {
    const next = (head + 1) % line.length;
    const v = line[head]*fraction + line[next]*(1-fraction);
    line[head] = loss * (v+last) * .5;
    head = next;
    last = v;
    return v;
  };
}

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
    piano: [196, .036, 2.3, [[1.002,.36],[2.001,.62],[3.004,.29],[4.01,.18],[5.02,.12],[6.04,.07]]],
    guitar: [146.83, .029, 1.95, []],
    box: [392, .078, 1.65, [[2.76,.095],[5.4,.018]]],
    harp: [261.63, .038, 2.25, []],
    bowl: [220, .14, 3.8, [[2.52,.33],[4.04,.14],[1.007,.35]]],
    pad: [98, 2.6, 5.2, [[1.003,.42],[1.5,.17],[2,.09]]],
    flute: [293.66, .49, 2.1, [[2,.16],[3,.057]]],
    drone: [98, 2.3, 5.6, [[1.005,.44],[1.5,.35],[3,.09]]]
  };
  const [base, attack, decay, partials] = instruments[id];
  // Each instrument has its own phrasing. Events contain semitones above
  // the base, time until the next note in seconds and relative strength.
  const phrase = {
    piano: [
      [-12,.21,.54],[7,1.8,.82],[4,2.6,.65],[2,4.7,.58],
      [-17,.17,.5],[0,2.3,.8],[4,1.4,.53],[7,4.4,.63],
      [-15,.32,.55],[9,2.6,.68],[7,1.5,.58],[4,5,.57],
      [-12,.23,.48],[2,2.8,.67],[0,5.8,.63]
    ],
    guitar: [
      [0,.55,.78],[7,.58,.52],[12,1.22,.48],[16,3.35,.46],
      [-5,.52,.81],[7,.62,.52],[11,1.8,.46],[14,3.6,.38],
      [-3,.7,.73],[4,.68,.52],[7,1.29,.55],[12,3.25,.47]
    ],
    harp: [
      [0,.38,.6],[7,.42,.64],[12,.63,.5],[16,4.9,.39],
      [14,.7,.48],[9,.6,.51],[4,5.5,.62],[2,.39,.51],[7,.57,.57],[14,5.6,.42]
    ],
    box: [[7,1.4,.8],[12,2.8,.54],[9,1.35,.6],[4,4.2,.56],[2,2.8,.64],[0,5.6,.65]],
    flute: [[0,4.8,.9],[2,2.9,.6],[7,6.5,.73],[5,4.2,.63],[2,7.4,.77]],
    bowl: [[0,12,.9],[0,16,.67],[0,13,.76]],
    pad: [[0,4,.72],[7,5,.56],[12,5,.43],[4,5,.53],[7,4,.56],[2,6,.45]],
    drone: [[0,7,.85],[0,8,.74],[0,6,.68]]
  }[id];
  let position = 0;
  for (let start = .02; start < buffer.duration; ) {
    const [step, spacing, strength] = phrase[position];
    const frequency = base * 2 ** (step / 12);
    const string = id === 'guitar' || id === 'harp' ? pluck(frequency,rate,id === 'harp') : null;
    const pan = .28 * (Math.random() - .5);
    const first = Math.floor(start * rate);
    const length = Math.min(buffer.length - first, Math.floor(rate * (attack + 5 * decay)));
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const rise = Math.min(1,t / attack);
      if (string) {
        const body = id === 'guitar' ? .29 * Math.sin(tau*103*t) * Math.exp(-12*t) : 0;
        const attackCurve = rise * rise * (3 - 2 * rise);
        const sample = .16 * strength * attackCurve * (string() + body);
        left[first+i] += sample * (1-pan);
        right[first+i] += sample * (1+pan);
        continue;
      }
      const env = rise * rise * (3-2*rise) * Math.exp(-Math.max(0,t - attack) / decay);
      const phase = tau * frequency * t + (id === 'flute'
        ? .28 * Math.sin(26 * t) * rise + 1.8 * Math.exp(-6*t) : 0);
      let val = Math.sin(phase);
      if (id === 'flute') val += .075 * (Math.random() - .5);
      if (id === 'piano') {
        // The hammer excites upper partials that fade faster than the strings.
        val *= .61 + .39 * Math.exp(-6*t);
        val += .13 * (Math.random()-.5) * Math.exp(-34*t);
        for (const [ratio, weight] of partials)
          val += weight * Math.exp(-t*(ratio-1)*.95) * Math.sin(phase*ratio);
      } else {
        for (const [ratio, weight] of partials) val += weight * env * Math.sin(phase * ratio);
      }
      const sample = .104 * strength * env * val;
      left[first+i] += sample * (1 - pan);
      right[first+i] += sample * (1 + pan);
    }
    position = (position + 1) % phrase.length;
    // Leave air between individual picks; keep the original melody and rests.
    const roundedSpacing = string ? Math.max(.62, spacing) : spacing;
    start += roundedSpacing * (.98 + Math.random() * .06);
  }
  if (['piano','harp','guitar'].includes(id)) {
    const depth = id === 'harp' ? .31 : .17;
    for (let i = 0; i < buffer.length; i++) {
      if (i >= 1751) left[i] += depth*right[i-1751];
      if (i >= 2341) right[i] += depth*left[i-2341];
    }
  }
  return buffer;
}

// The tail finishes on the sample immediately preceding loopStart.
function blendSeam(buffer) {
  const size = Math.floor(Math.min(buffer.sampleRate * 2, buffer.length / 10));
  if (!size) return 0;
  const end = buffer.length - size;
  // Use one stereo-linked estimate for the whole join. Equal-power weights
  // suit unrelated ambience but would swell by ~3 dB on matching drones.
  let dot = 0, headEnergy = 0, tailEnergy = 0;
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const samples = buffer.getChannelData(ch);
    for (let i = 0; i < size; i++) {
      const a = samples[end+i], b = samples[i];
      dot += a*b; headEnergy += b*b; tailEnergy += a*a;
    }
  }
  const rho = Math.max(0, Math.min(1, dot / (Math.sqrt(headEnergy*tailEnergy) || 1)));
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const samples = buffer.getChannelData(ch);
    for (let i = 0; i < size; i++) {
      const p = i / size * Math.PI / 2;
      const a = Math.cos(p), b = Math.sin(p);
      samples[end+i] = (samples[end+i]*a + samples[i]*b) / Math.sqrt(1 + 2*rho*a*b);
    }
  }
  return size / buffer.sampleRate;
}
