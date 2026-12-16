import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const ui = read('index.html');
const source = ['language.js', 'catalog.js', 'audio.js', 'synth.js'].map(read).join('\n');
const { sounds, presets, labels, languages, Mixer, synthesize, blendSeam } = vm.runInNewContext(
  source + '\n({sounds, presets, labels, languages, Mixer, synthesize, blendSeam})',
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
    assert.ok(credits.includes('('+file+')'), file);
  }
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
    assert.deepEqual(ramps, [[0,12],[1,sleep ? 20 : 12.6],[1,sleep ? 792 : 882],[0,912]]);
    ramps.length = 0;
    mixer.schedule(null, sleep, true);
    assert.equal(ramps.at(-1)[0], 1);
  }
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
