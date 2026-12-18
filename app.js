'use strict';

const $ = id => document.getElementById(id);
const clamp = value => Math.max(0, Math.min(100, Number(value) || 0));
const selected = () => sounds.filter(s => levels[s.id]);
const times = [0, 15, 30, 45, 60, 90, 120];
const cards = new Map();
const levels = {...presets[0][1]};
const remembered = {};
const mixer = new Mixer(trackState, failed);
let timer = 30, playing = false, busy = false, session = 0, seconds = 1800;
let endTime = null, tickHandle, dimHandle, autoDimmed = false, noticeHandle;
let removed, mixes = [];
let layered = false, visiblePresets = [];

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function persist(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

const old = read('dem-em-mix-v1', null);
const previous = read('dem-em-mixes', old?.levels ? [{...old, name:t('initial')}] : []);
if (Array.isArray(previous)) mixes = previous.filter(m => typeof m?.name === 'string' && m.levels);
const memory = read('dem-em-volumes', {});
for (const {id} of sounds) remembered[id] = clamp(memory[id]) || 35;
for (const id of Object.keys(levels)) levels[id] = Math.min(levels[id], clamp(memory[id]) || levels[id]);
$('master').value = clamp(read('dem-em-master', 34));
$('softness').value = clamp(read('dem-em-softness', 65));
$('sleep').checked = read('dem-em-sleep', false) === true;

function tell(key, extra = '') {
  clearTimeout(noticeHandle);
  $('notice').textContent = key ? [extra, t(key)].filter(Boolean).join(' · ') : '';
  if (key) noticeHandle = setTimeout(() => tell(), 6200);
}

function button(text, action) {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = action;
  return b;
}

const paths = {
  weather: 'M5 14a4 4 0 0 1 1-8 6 6 0 0 1 11 2 3 3 0 0 1 1 6 M9 13l-2 5m6-4-2 6m6-7-2 5',
  nature: 'M5 18Q1 7 12 6q6 0 8-3 1 18-13 15 M3 21 15 10',
  ocean: 'M2 8q3-3 6 0t6 0 7 0M2 13q3-3 6 0t6 0 7 0M2 18q3-3 6 0t6 0 7 0',
  wind: 'M2 8h10a3 3 0 1 0-3-3M3 12h16a2 2 0 1 0-2-2M5 16h8a3 3 0 1 1-3 3',
  fire: 'M12 21C0 20 7 9 9 9q0 3 2 3 4-5 0-10 8 4 8 12a7 7 0 0 1-7 7Z',
  pages: 'M12 7q-5-3-10-2v13q5-1 10 2 5-3 10-2V5q-5-1-10 2v13',
  cat: 'M4 11V4l5 4h6l5-4v7c4 13-20 13-16 0ZM8 13h1m6 0h1m-5 3h2',
  asmr: 'M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4',
  places: 'M3 21V9l9-7 9 7v12H3ZM9 21v-8h6v8',
  japan: 'M5 6q0-3 7-3t7 3v9q0 3-3 3H8q-3 0-3-3Zm0 5h14M9 18l-3 3m9-3 3 3M8 14h1m6 0h1',
  home: 'M3 9h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Zm14 1h2a3 3 0 0 1 0 6h-2M8 6V3m5 3V3',
  noise: 'M3 9q3-9 9 0t9 0M3 15q3-9 9 0t9 0',
  music: 'M9 17V6l11-3v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0m11-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  bowl: 'M2 10h20q-2 9-10 9T2 10ZM8 21h8M8 7q-3-2 0-4m7 4q-3-2 0-4'
};

for (const sound of sounds) {
  const {id, group} = sound;
  const card = document.createElement('article');
  card.className = 'sound';
  card.dataset.id = id;
  card.innerHTML = `<button class="sound-toggle" aria-pressed="false">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[id] || paths[group]}"/></svg>
    <span class="check" aria-hidden="true"></span><span class="sound-name"></span></button>
    <div class="sound-bottom"><input type="range" min="0" max="100" value="0"><output>0%</output></div>`;
  const toggle = card.querySelector('button'), slider = card.querySelector('input');
  cards.set(id, {card, toggle, slider, value:card.querySelector('output')});
  toggle.onclick = () => {
    change(sound, levels[id] ? 0 : remembered[id]);
    refresh();
  };
  slider.oninput = () => { change(sound, Number(slider.value)); refresh(); };
  slider.onchange = () => persist('dem-em-volumes', remembered);
  $('sounds').append(card);
}

function change(sound, volume, sync = true) {
  const {id} = sound;
  levels[id] = volume;
  if (volume) remembered[id] = volume;
  const {card, toggle, slider, value} = cards.get(id);
  card.classList.toggle('selected', volume > 0);
  toggle.setAttribute('aria-pressed', String(volume > 0));
  slider.value = volume;
  value.textContent = volume + '%';
  if (sync && (mixer.active || !volume)) mixer.set(sound, volume);
}

function showPresets(large) {
  layered = large;
  // Older cached pages have a single row and no group buttons.
  $('simple')?.setAttribute('aria-pressed', String(!large));
  $('layered')?.setAttribute('aria-pressed', String(large));
  visiblePresets = $('layered')
    ? presets.filter(([, mix]) => (Object.keys(mix).length >= 5) === large)
    : presets;
  $('presets').replaceChildren(...visiblePresets.map(([names, mix]) => {
    const b = button(localize(names), () => applyMix(mix));
    const ids = Object.keys(mix);
    if (ids.length >= 5 && labels.soundUnit) {
      const count = document.createElement('small');
      count.textContent = ids.length + ' ' + t('soundUnit');
      b.append(' ', count);
    }
    b.title = ids.map(id => localize(sounds.find(s => s.id === id).names)).join(' · ');
    return b;
  }));
  $('presets').scrollLeft = 0;
  markPreset();
}

function markPreset() {
  Array.from($('presets').children).forEach((b, i) => {
    const mix = visiblePresets[i][1];
    const match = sounds.every(s => (levels[s.id] || 0) === (mix[s.id] || 0));
    b.classList.toggle('active', match);
    b.setAttribute('aria-pressed', String(match));
  });
}

$('simple')?.addEventListener('click', () => showPresets(false));
$('layered')?.addEventListener('click', () => showPresets(true));

function applyMix(next) {
  for (const sound of sounds) change(sound, clamp(next[sound.id]), !mixer.active);
  if (mixer.active && selected().length) mixer.transition(sounds, levels);
  else if (mixer.active) for (const sound of sounds) mixer.set(sound, 0);
  persist('dem-em-volumes', remembered);
  resetFilter(selected().length && $('category').value === 'selected' ? 'selected' : 'all');
  refresh();
}

function refresh() {
  const active = selected().sort((a,b) => levels[b.id] - levels[a.id]);
  const names = active.map(s => localize(s.names));
  if (mixer.file) names.push(t('file'));
  if (!names.length && (playing || busy)) pause(true);
  $('count').textContent = t('selected') + ' (' + names.length + ')';
  $('play-subtitle').textContent = names.length ? names.slice(0,2).join(' + ') +
    (names.length > 2 ? ' +' + (names.length-2) : '') : t('select');
  $('play-subtitle').title = names.join(' + ');
  $('play').disabled = !names.length || busy;
  $('play').textContent = t(playing ? 'pause' : 'play');
  $('play-title').textContent = t(busy ? 'loading' : playing ? 'playing' : 'ready');
  document.body.classList.toggle('is-playing', playing);
  if ('mediaSession' in navigator) {
    const media = navigator.mediaSession;
    media.playbackState = playing ? 'playing' : 'paused';
    if ('MediaMetadata' in window && media.metadata?.title !== $('play-subtitle').textContent)
      media.metadata = new MediaMetadata({title:$('play-subtitle').textContent, artist:'Đêm êm'});
  }
  markPreset();
  if ($('category').value === 'selected') filterSounds();
  document.dispatchEvent(new CustomEvent('scenechange', {detail:active[0]}));
}

function trackState(state, id) {
  if (id) cards.get(id).card.setAttribute('aria-busy', String(state === 'loading'));
  if (state === 'interrupted' && mixer.speakerBoost) setSpeakerBoost(false);
  if (state === 'interrupted' && playing && !document.hidden) {
    pause();
    tell('interrupted');
  }
}

function failed(id) {
  if (id === 'file') {
    removeFile();
    tell('fileError');
  } else {
    const sound = sounds.find(s => s.id === id);
    change(sound, 0);
    tell('missing', localize(sound.names));
    refresh();
  }
}

const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ','d');
function filterSounds() {
  const group = $('category').value;
  const query = normalize($('search').value.trim());
  let visible = 0;
  for (const {id, names, group:category} of sounds) {
    const show = group === 'selected' ? levels[id] : group === 'all' || category === group;
    const {card} = cards.get(id);
    card.hidden = !show || !normalize(names.join(' ')).includes(query);
    if (!card.hidden) visible++;
  }
  $('count').setAttribute('aria-pressed', String(group === 'selected'));
  $('empty').hidden = !!visible;
}

function resetFilter(group = 'all') {
  $('category').value = group;
  $('search').value = '';
  filterSounds();
}
$('search').oninput = $('category').onchange = filterSounds;
$('count').onclick = () => resetFilter($('category').value === 'selected' ? 'all' : 'selected');
$('show').onclick = () => resetFilter();
$('reset').onclick = () => {
  pause(true);
  removeFile();
  applyMix({});
};

function remaining() { return endTime === null ? seconds : Math.max(0, (endTime - Date.now()) / 1000); }
function renderTime() {
  const n = Math.ceil(remaining());
  const pad = value => String(value).padStart(2,'0');
  const text = remaining() === null ? '∞' : pad(Math.floor(n/60)) + ':' + pad(n%60);
  if ($('remaining').textContent !== text) $('remaining').textContent = text;
}
function tick() {
  renderTime();
  if (playing && endTime !== null && Date.now() >= endTime) {
    pause(true);
    tell('end');
  }
}
function schedule(start = false) {
  endTime = seconds == null ? null : Date.now() + seconds * 1000;
  mixer.schedule(seconds, $('sleep').checked, start);
  clearInterval(tickHandle);
  if (endTime !== null) tickHandle = setInterval(tick, 500);
  renderTime();
}
function updateTimer() {
  timer = Number($('timer').value);
  seconds = timer * 60 || null;
  if (playing) schedule();
  renderTime();
  hint();
}
function hint() {
  $('timer-help').textContent = $('sleep').checked ? t(timer ? 'sleepHint' : 'noEnd') : timer ? t('normalHint') : '';
}
function dim(value, automatic = false) {
  autoDimmed = value && automatic;
  clearTimeout(dimHandle);
  document.body.classList.toggle('dimmed', value);
  $('undim').hidden = !value;
  if (!automatic) $(value ? 'undim' : 'dim').focus({preventScroll:true});
}
function autoDim() {
  clearTimeout(dimHandle);
  if (playing && $('sleep').checked) dimHandle = setTimeout(() => dim(true, true), 10000);
  else if (autoDimmed) dim(false, true);
}
$('dim').onclick = () => dim(true);
$('undim').onclick = () => dim(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('undim').hidden) dim(false);
});
$('timer').onchange = updateTimer;
$('sleep').onchange = () => {
  persist('dem-em-sleep', $('sleep').checked);
  if (playing) mixer.schedule(remaining(), $('sleep').checked);
  hint();
  autoDim();
};
$('master').oninput = () => {
  $('master-value').textContent = $('master').value + '%';
  mixer.setMaster(Number($('master').value));
};
$('master').onchange = () => persist('dem-em-master', Number($('master').value));

// Output choice is temporary. Never restore boost from storage or a saved mix.
function setSpeakerBoost(enabled) {
  mixer.setSpeakerBoost(enabled);
  if ($('speaker')) $('speaker').checked = enabled;
  const label = $('master-label');
  if (label) {
    label.dataset.text = enabled ? 'boostedMaster' : 'master';
    label.textContent = t(label.dataset.text);
  }
}
$('speaker')?.addEventListener('change', event => setSpeakerBoost(event.target.checked));
navigator.mediaDevices?.addEventListener?.('devicechange', () => {
  if (!mixer.speakerBoost) return;
  setSpeakerBoost(false);
  tell('speakerReset');
});
window.addEventListener('pageshow', () => setSpeakerBoost(false));

$('softness').oninput = () => {
  $('tone-value').textContent = $('softness').value + '%';
  mixer.setSoftness(Number($('softness').value));
};
$('softness').onchange = () => persist('dem-em-softness', Number($('softness').value));

function pause(clear = false) {
  if (mixer.speakerBoost) setSpeakerBoost(false);
  session++;
  seconds = remaining();
  endTime = null;
  busy = playing = false;
  clearInterval(tickHandle);
  mixer.pause(clear);
  autoDim();
  renderTime();
  refresh();
}

async function play() {
  if (playing || busy || (!selected().length && !mixer.file)) return;
  const current = ++session;
  busy = true;
  tell();
  refresh();
  try {
    const start = mixer.start(Number($('master').value));
    const tracks = selected().map(sound => mixer.set(sound, levels[sound.id]));
    await Promise.all([start, ...tracks]);
    if (current !== session) return;
    if (seconds === 0) seconds = timer * 60 || null;
    playing = true;
    schedule(true);
    autoDim();
  } catch {
    if (current !== session) return;
    pause(true);
    tell('error');
  } finally {
    if (current === session) { busy = false; refresh(); }
  }
}

$('play').onclick = () => playing ? pause() : play();
if ('mediaSession' in navigator) {
  for (const [action, handler] of Object.entries({play, pause:() => pause(), stop:() => pause(true)})) {
    try { navigator.mediaSession.setActionHandler(action, handler); } catch {}
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !playing) return;
  tick();
  if (!playing) return;
  mixer.schedule(remaining(), $('sleep').checked);
  if (mixer.ctx.state !== 'running' || mixer.output?.paused) {
    pause();
    tell('interrupted');
  }
});

function saveList(next) {
  if (!persist('dem-em-mixes', next)) { tell('saveError'); return false; }
  mixes = next;
  showSaved();
  return true;
}
function showSaved() {
  $('restore').textContent = t('saved') + ' (' + mixes.length + ')';
  const list = $('saved-list');
  list.replaceChildren();
  if (!mixes.length) list.textContent = t('noneSaved');
  mixes.forEach((mix, index) => {
    const row = document.createElement('div');
    const load = button(mix.name, () => {
      $('master').value = clamp(mix.master);
      $('master').oninput();
      $('master').onchange();
      if (mix.softness != null) {
        $('softness').value = clamp(mix.softness);
        $('softness').oninput();
        $('softness').onchange();
      }
      $('sleep').checked = !!mix.sleep;
      $('sleep').onchange();
      $('timer').value = times.includes(mix.timer) ? mix.timer : 30;
      updateTimer();
      applyMix(mix.levels);
      showPresets(selected().length >= 5);
      panel();
    });
    const remove = button(t('remove'), () => {
      if (saveList(mixes.filter(m => m !== mix))) {
        removed = {mix, index};
        $('deleted').hidden = false;
        $('undo').focus();
      }
    });
    remove.setAttribute('aria-label', t('remove') + ' ' + mix.name);
    row.append(load, remove);
    list.append(row);
  });
}
function panel(id) {
  for (const [control, area] of [['save','save-form'],['restore','saved-list']]) {
    const open = id === area && $(area).hidden;
    $(area).hidden = !open;
    $(control).setAttribute('aria-expanded', String(open));
  }
  if (!$('save-form').hidden) $('name').focus();
}
$('save').onclick = () => {
  if (!selected().length) return tell('needSound');
  panel('save-form');
};
$('restore').onclick = () => panel('saved-list');
$('cancel').onclick = () => { panel(); $('save').focus(); };
$('save-form').onsubmit = event => {
  event.preventDefault();
  const name = $('name').value.trim();
  if (!selected().length) return tell('needSound');
  if (!name || mixes.some(m => m.name === name)) {
    tell(name ? 'newName' : 'mixName');
    $('name').select();
    return;
  }
  const mix = {name, levels:{...levels}, timer, master:Number($('master').value),
    softness:Number($('softness').value), sleep:$('sleep').checked};
  if (!saveList([...mixes, mix])) return;
  $('name').value = '';
  panel();
  $('restore').focus();
  tell('savedOk');
};
$('undo').onclick = () => {
  if (!removed) return;
  const next = mixes.slice();
  next.splice(removed.index, 0, removed.mix);
  if (saveList(next)) {
    removed = null;
    $('deleted').hidden = true;
    $('restore').focus();
  }
};

function removeFile() {
  mixer.detach();
  $('upload').value = '';
  $('filename').textContent = t('noFile');
  $('custom').hidden = true;
  refresh();
}
$('remove-file').onclick = removeFile;
$('choose-file').onclick = () => $('upload').click();
$('upload').onchange = event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    mixer.attach(file, Number($('custom-volume').value));
    $('filename').textContent = file.name;
    $('custom').hidden = false;
    refresh();
  } catch { failed('file'); }
};
$('custom-volume').oninput = () => {
  mixer.file?.gain.gain.setTargetAtTime(Number($('custom-volume').value) * .005, mixer.ctx.currentTime, .1);
};

function renderLanguage() {
  translatePage();
  $('language').value = lang;
  $('search').placeholder = t('search');
  $('name').placeholder = t('mixName');
  if (!mixer.file) $('filename').textContent = t('noFile');
  $('timer').replaceChildren(...times.map(m => new Option(m ? m + t('min') : t('unlimited'), m)));
  $('timer').value = timer;
  showPresets(layered);
  const filter = $('category').value || 'all';
  const options = ['all','selected',...Object.keys(groups)];
  $('category').replaceChildren(...options.map(key => {
    const count = key === 'all' ? sounds.length : Object.keys(groups[key] || {}).length;
    return new Option(t(key) + (count ? ' (' + count + ')' : ''), key);
  }));
  $('category').value = filter;
  for (const {id,names,file} of sounds) {
    const {card, toggle, slider} = cards.get(id);
    const name = localize(names);
    card.querySelector('.sound-name').textContent = name;
    toggle.title = t(file ? 'recorded' : 'synth');
    slider.setAttribute('aria-label', t('volume') + ' ' + name);
  }
  hint();
  showSaved();
  filterSounds();
  refresh();
  document.dispatchEvent(new Event('languagechange'));
}

$('language').onchange = event => {
  lang = event.target.value;
  try { localStorage.setItem('dem-em-language', lang); } catch {}
  tell();
  renderLanguage();
};

for (const sound of sounds) change(sound, levels[sound.id] || 0);
$('master').oninput();
$('softness').oninput();
renderLanguage();
renderTime();
