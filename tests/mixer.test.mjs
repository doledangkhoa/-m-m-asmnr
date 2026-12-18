import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const ui = read('index.html');
const source = ['language.js', 'catalog.js', 'audio.js', 'synth.js'].map(read).join('\n');
const { sounds, presets, labels, languages, Mixer, synthesize, blendSeam, softenPeaks, speakerCurve } = vm.runInNewContext(
  source + '\n({sounds, presets, labels, languages, Mixer, synthesize, blendSeam, softenPeaks, speakerCurve})',
  { Math }
);

test('all mixer controls and file messages have Vietnamese and English labels', () => {
  assert.deepEqual([...languages], ['vi', 'en']);
  const keys = Array.from(ui.matchAll(/data-(?:label|text)="([^"]+)"/g), match => match[1]);
  for (const key of [...keys,'chooseFile','noFile','removeFile','fileError']) assert.ok(labels[key], key);
  for (const pair of [...Object.values(labels), ...sounds.map(s => s.names), ...presets.map(p => p[0])]) {
    assert.equal(pair.length, 2);
    assert.ok(pair.every(name => name.trim().length));
  }
  assert.match(ui, /type="file"[^>]*hidden/);
  assert.equal((ui.match(/<option value=/g) || []).length, 2);
});

test('every preset references a sound and every recording has a credit', () => {
  const credits = read('AUDIO.md');
  const ids = new Set(sounds.map(s => s.id));
  assert.equal(ids.size, 59);
  assert.equal(sounds.length, ids.size);
  assert.equal(sounds.filter(s => s.file).length, 47);
  for (const [,mix] of presets) for (const id of Object.keys(mix)) assert.ok(ids.has(id),id);
  for (const { file } of sounds.filter(s => s.file)) {
    assert.ok(existsSync(new URL('../'+file, import.meta.url)), file);
    assert.ok(credits.includes('('+file.split('?')[0]+')'), file);
  }
});

test('the presets have distinct foregrounds and no repeated pair of main sounds', () => {
  const leads = new Set(), pairs = new Set();
  for (const [[,title], mix] of presets) {
    const [lead, second] = Object.keys(mix).sort((a,b) => mix[b]-mix[a]);
    assert.ok(mix[lead] > mix[second],title);
    leads.add(lead);
    pairs.add([lead,second].sort().join('/'));
  }
  assert.equal(presets.length,22);
  assert.equal(leads.size,presets.length);
  assert.equal(pairs.size,presets.length);
});

test('each size from five to eight has two mixes with a distinct lead and restrained levels', () => {
  const mixes = presets.map(([, mix]) => Object.values(mix));
  for (const size of [5, 6, 7, 8]) {
    const group = mixes.filter(values => values.length === size);
    assert.ok(group.length >= 2);
    for (const values of group) {
      const [lead, ...details] = values;
      assert.ok(details.every(v => v > 0 && v < lead));
      assert.ok(values.reduce((total,v) => total + v, 0) <= 100);
      assert.ok(Math.hypot(...values) <= Math.hypot(48,12));
    }
  }
});

test('offline installation requests the root page and scripts under the same revision', async () => {
  const handlers = {};
  let installed;
  const scope = 'https://example.org/mixer/';
  vm.runInNewContext(read('sw.js'), {
    URL, Request,
    self: {
      registration:{scope}, skipWaiting(){},
      addEventListener:(event, fn) => { handlers[event] = fn; }
    },
    caches:{open:async () => ({addAll:async requests => { installed = requests; }})}
  });
  let work;
  handlers.install({waitUntil:promise => { work = promise; }});
  await work;
  const urls = installed.map(request => new URL(request.url));
  const rev = urls.find(url => url.pathname === '/mixer/').searchParams.get('rev');
  assert.ok(rev);
  for (const path of ['index.html', 'catalog.js', 'language.js', 'app.js', 'style.css']) {
    assert.ok(urls.some(url => url.href === scope + path + '?rev=' + rev), path);
  }
});

test('a remastered track updates online and can fall back to the earlier take offline', async () => {
  const scope = 'https://example.org/mixer/';
  const handlers = {};
  let online = false;
  const saved = new Map();
  const cache = {
    match(req, opts) { return saved.get(opts.ignoreSearch ? req.url.split('?')[0] : req.url); },
    put(req, value) { saved.set(req.url, value); }
  };
  vm.runInNewContext(read('sw.js'), {
    self: {registration:{scope}, addEventListener:(name,fn) => { handlers[name] = fn; }},
    caches:{open:async () => cache},
    fetch:async () => {
      if (!online) throw Error('offline');
      return new Response('new recording');
    }
  });
  const file = sounds.find(s => s.id === 'cat').file;
  const request = new Request(scope + file);
  saved.set(request.url.split('?')[0], new Response('older recording'));
  const play = async () => {
    let result;
    handlers.fetch({request,respondWith:promise => { result = promise; }});
    return (await result).text();
  };
  assert.equal(await play(), 'older recording');
  online = true;
  assert.equal(await play(), 'new recording');
  online = false;
  assert.equal(await play(), 'new recording');
});

test('sleep and standard timers fade to silence at the deadline', () => {
  const mixer = new Mixer();
  mixer.ctx = {currentTime:12};
  for (const sleep of [false,true]) {
    const ramps = [];
    mixer.fade = {gain:{
      value:0, cancelScheduledValues(){}, setValueAtTime:(...args) => ramps.push(args),
      linearRampToValueAtTime:(...args) => ramps.push(args)
    }};
    mixer.schedule(900, sleep, true);
    assert.deepEqual(ramps, [[0,12],[1,sleep ? 20 : 15],[1,sleep ? 792 : 882],[0,912]]);
    ramps.length = 0;
    mixer.schedule(null, sleep, true);
    assert.equal(ramps.at(-1)[0], 1);
  }
});

test('a sudden splash is reduced on both channels without raising the quiet parts', () => {
  const left = new Float32Array(72000).fill(.025);
  left.fill(.4, 24000, 26400);
  const right = left.map(v => v * .5);
  const original = left.slice();
  softenPeaks({length:left.length, sampleRate:24000, numberOfChannels:2, getChannelData:i => [left,right][i]});
  assert.equal(left[0],original[0]);
  assert.ok(left[24000] < .17);
  assert.equal(left.at(-1),original.at(-1));
  assert.ok(left.every((v,i) => v <= original[i] && right[i] === v * .5));
});

test('phone speaker boost lifts quiet signals without adding DC or hard clipping', () => {
  const curve = speakerCurve();
  const middle = (curve.length-1)/2;
  assert.equal(curve[middle],0);
  assert.equal(curve[middle + middle/16],.25);
  assert.ok(curve.at(-1) > .85 && curve.at(-1) < .91);
  for (let i = 1; i < curve.length; i++) {
    assert.ok(curve[i] >= curve[i-1]);
    assert.ok(Math.abs(curve[i]+curve[curve.length-1-i]) < 1e-6);
  }
});

test('speaker boost is opt-in and crossfades back to normal without changing master level', () => {
  const mixer = new Mixer();
  assert.equal(mixer.speakerBoost,false);
  assert.match(ui, /id="speaker"[^>]+role="switch"/);
  assert.ok(labels.boostedMaster && labels.speakerReset);
  mixer.setSpeakerBoost(true);
  assert.equal(mixer.speakerBoost,true);
  const changes = [];
  function node() {
    return {frequency:{},Q:{},gain:{
      value:1, cancelScheduledValues(){}, setValueAtTime(){},
      linearRampToValueAtTime:(...args)=>changes.push(args)
    }, connect(n){return n;}};
  }
  mixer.ctx = {currentTime:2,createGain:node,createBiquadFilter:node,createWaveShaper:node};
  mixer.master = {gain:{value:.34}};
  mixer.normal = node();
  mixer.treble = node();
  mixer.setSpeakerBoost(true);
  const path = mixer.speaker;
  mixer.setSpeakerBoost(false);
  assert.deepEqual(changes.map(c=>c[0]),[0,1,1,0]);
  assert.deepEqual(changes.map(c=>c[1]),[3.4,3.4,2.08,2.08]);
  assert.equal(mixer.master.gain.value,.34);
  mixer.setSpeakerBoost(true);
  assert.equal(mixer.speaker,path);
});

test('treble can be dialed down and reset without a volume jump', () => {
  const mixer = new Mixer();
  const changes = [];
  mixer.ctx = {currentTime:4};
  mixer.treble = {gain:{setTargetAtTime:(...args) => changes.push(args)}};
  mixer.setSoftness(100);
  mixer.setSoftness(0);
  assert.ok(Math.abs(changes[0][0]+14) < .001);
  assert.ok(changes[1][0] === 0);
  assert.ok(changes.every(args => args[2] > 0));
});

test('switching back while a preset loads keeps the original track playing', async () => {
  const mixer = new Mixer();
  const levels = {rain:0, swell:45};
  let finish;
  const download = new Promise(resolve => { finish = resolve; });
  mixer.tracks.set('rain', {source:{}});
  mixer.tracks.set('swell', {});
  mixer.set = () => download;
  const released = [];
  mixer.release = id => released.push(id);
  mixer.transition(sounds,levels);
  assert.equal(released.length,0);
  levels.rain = 40;
  levels.swell = 0;
  mixer.transition(sounds,levels);
  finish();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(released,['swell']);
});

test('a quick switch cancels stale downloads and holds the old sound for the latest lead', async () => {
  const mixer = new Mixer();
  const finish = new Map();
  mixer.tracks.set('rain', {source:{}});
  mixer.set = ({id}) => {
    const ready = new Promise(resolve => finish.set(id, resolve));
    mixer.tracks.set(id, {ready});
    return ready;
  };
  mixer.release = id => {
    mixer.tracks.delete(id);
    finish.get(id)?.();
  };
  mixer.transition(sounds, {grove:40, brown:8});
  mixer.transition(sounds, {drizzle:6, swell:36, boat:12, wind:8, piano:4});
  finish.get('drizzle')();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(!mixer.tracks.has('grove') && !mixer.tracks.has('brown'));
  assert.ok(mixer.tracks.has('rain'));
  finish.get('swell')();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(!mixer.tracks.has('rain'));
  assert.equal(mixer.tracks.size, 5);
});

test('two quiet scenes use different sustained leads and optional backgrounds', () => {
  for (const [title,id] of [['Stillwater dusk','pad'],['Before dawn','drone']]) {
    const [,mix] = presets.find(([[,en]]) => en === title);
    assert.equal(Object.keys(mix).sort((a,b) => mix[b]-mix[a])[0], id);
    assert.ok(Object.values(mix).reduce((a,b) => a+b,0) < 50);
    assert.ok(Object.keys(mix).every(key => !['white','pink','brown','thunder','clock','whisper'].includes(key)));
  }
});

test('matching stereo tones do not swell at the loop crossfade', () => {
  const data = [new Float32Array(1000).fill(.2), new Float32Array(1000).fill(.1)];
  assert.equal(blendSeam({length:1000,sampleRate:100,numberOfChannels:2,getChannelData:i=>data[i]}),1);
  for (const channel of data) assert.ok(channel.every(x => Math.abs(x-channel[0]) < 1e-6));
});

test('the generated stereo buffers contain audio and a continuous loop boundary', () => {
  const context = {
    createBuffer(numberOfChannels, length, sampleRate) {
      // A short excerpt exercises the entire signal path without generating minutes of audio.
      length = sampleRate * 2;
      const data = Array.from({length:numberOfChannels}, () => new Float32Array(length));
      return {numberOfChannels,length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i]};
    }
  };
  for (const sound of sounds.filter(s => !s.file)) {
    const buffer = synthesize(context, sound);
    const loopStart = blendSeam(buffer) * buffer.sampleRate;
    for (let channel=0; channel<2; channel++) {
      const data = buffer.getChannelData(channel);
      assert.ok(data.some(v => Math.abs(v) > .01),sound.id);
      assert.ok(data.every(Number.isFinite),sound.id);
      assert.ok(Math.abs(data.at(-1)-data[loopStart-1]) < .001,sound.id);
    }
  }
});
