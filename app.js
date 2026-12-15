'use strict';
const sounds = [
  {id:'rain', name:'Mưa nhẹ', group:'nature', symbol:'⋮ ⋮ ⋮'},
  {id:'ocean', name:'Sóng biển', group:'nature', symbol:'∿ ∿'},
  {id:'wind', name:'Gió qua cây', group:'nature', symbol:'≋'},
  {id:'stream', name:'Suối chảy', group:'nature', symbol:'≈ ≈'},
  {id:'fire', name:'Lửa tí tách', group:'nature', symbol:'⋰ ⋱'},
  {id:'birds', name:'Chim rừng', group:'nature', symbol:'⌁'},
  {id:'crickets', name:'Đêm côn trùng', group:'nature', symbol:'⋯ ⋯'},
  {id:'brown', name:'Nhiễu nâu', group:'noise', symbol:'∿'},
  {id:'pink', name:'Nhiễu hồng', group:'noise', symbol:'≋'},
  {id:'white', name:'Nhiễu trắng', group:'noise', symbol:'⋮⋮⋮'},
  {id:'fan', name:'Quạt đều', group:'noise', symbol:'≡'},
  {id:'bowl', name:'Chuông ngân', group:'calm', symbol:'◡'}
];
const presets = {rain:{rain:65,brown:25},coast:{ocean:65,wind:25},forest:{stream:45,birds:20,wind:25},warm:{fire:60,brown:25,bowl:15}};
const $ = id => document.getElementById(id);
let levels = Object.fromEntries(sounds.map(s => [s.id, s.id === 'rain' ? 55 : 0]));
let context, masterGain, timerGain, compressor;
let playing = false, busy = false, deadline = null, remainingSeconds = 1800;
let customAudio = null, customGain = null, customUrl = null, customSource = null;
let importGeneration = 0;
const channels = new Map();
const storageKey = 'dem-em-mix-v1';
let saved = null;
try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
function tell(text) { $('notice').textContent = text; }
function buildCards() {
  $('sounds').innerHTML = sounds.map(s => `<article class="sound" data-id="${s.id}"><button class="sound-toggle" aria-label="${s.name}" aria-pressed="false"><span><span class="sound-symbol" aria-hidden="true">${s.symbol}</span><span class="sound-name">${s.name}</span></span><span class="check" aria-hidden="true"></span></button><div class="sound-bottom"><input type="range" min="0" max="100" value="${levels[s.id]}" aria-label="Âm lượng ${s.name}"><output>${levels[s.id]}%</output></div></article>`).join('');
  document.querySelectorAll('.sound').forEach(card => {
    const id = card.dataset.id;
    card.querySelector('button').onclick = () => { levels[id] = levels[id] > 0 ? 0 : 50; updateMix(); };
    card.querySelector('input').oninput = event => { levels[id] = Number(event.target.value); updateMix(); };
  });
  updateMix();
}
function updateMix() {
  const active = sounds.filter(s => levels[s.id] > 0);
  document.querySelectorAll('.sound').forEach(card => {
    const volume = levels[card.dataset.id];
    card.classList.toggle('selected', volume > 0);
    card.querySelector('button').setAttribute('aria-pressed', String(volume > 0));
    card.querySelector('input').value = volume;
    card.querySelector('output').textContent = `${volume}%`;
    if (context && volume > 0 && !channels.has(card.dataset.id)) createChannel(card.dataset.id);
    const channel = channels.get(card.dataset.id);
    if (channel) channel.gain.gain.setTargetAtTime(volume / 100 * .4, context.currentTime, .15);
  });
  $('count').textContent = `${active.length + Number(!!customAudio)} âm được chọn`;
  $('play-subtitle').textContent = active.length ? active.map(s => s.name).slice(0,2).join(' + ') + (active.length > 2 ? ` + ${active.length - 2} âm` : '') : customAudio ? 'Âm thanh của bạn' : 'Chọn một âm thanh để bắt đầu';
  document.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('active', sounds.every(s => levels[s.id] === (presets[b.dataset.preset][s.id] || 0))));
  $('restore').disabled = !saved;
}
// Every texture is generated locally. No recordings, requests, or tracking.
function createBuffer(id) {
  const rate = 24000, duration = 24, length = rate * duration;
  const buffer = context.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let low = 0, mid = 0, pink = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate, white = Math.random() * 2 - 1;
      low = .997 * low + .003 * white;
      mid = .96 * mid + .04 * white;
      pink = .985 * pink + .015 * white;
      let sample = 0;
      switch (id) {
        case 'rain': sample = .7 * mid + .16 * white; break;
        case 'ocean': sample = mid * 2.6 * (.5 + .35 * Math.sin(2 * Math.PI * t / 8)); break;
        case 'wind': sample = low * 6 * (.65 + .25 * Math.sin(2 * Math.PI * t / 12)); break;
        case 'stream': sample = mid * 1.4 + Math.sin(2*Math.PI*(900*t+2*Math.sin(t*7))) * .015; break;
        case 'fire': sample = low * 2.5 + (Math.random() > .9994 ? white * .35 : 0); break;
        case 'brown': sample = low * 7; break;
        case 'pink': sample = pink * 2.2 + mid * .4 + white * .035; break;
        case 'white': sample = white * .32; break;
        case 'fan': sample = low * 3 + mid * .7 + Math.sin(t*2*Math.PI*80)*.025; break;
        case 'birds': {
          const phase = (t + ch * .7) % 4;
          if (phase < .6) sample = Math.sin(2*Math.PI*(1600*phase+700*phase*phase)) * Math.sin(Math.PI*phase/.6)**2 * .12;
          break;
        }
        case 'crickets': {
          const chirp = (t % .25) / .25;
          sample = Math.sin(t*2*Math.PI*3300) * Math.sin(Math.PI*chirp)**8 * (.5+.5*Math.sin(t*2*Math.PI/6)) * .08;
          break;
        }
        case 'bowl': {
          const phase = t % 12;
          const env = Math.min(1, phase / .05) * Math.exp(-phase / 2.6);
          sample = (Math.sin(2*Math.PI*220*phase)+.35*Math.sin(2*Math.PI*554.4*phase)+.15*Math.sin(2*Math.PI*880*phase))*env*.12;
          break;
        }
      }
      data[i] = Math.max(-.8, Math.min(.8, sample));
    }
    // Equal-power overlap makes the random texture continuous at the loop seam.
    const overlap = 2400;
    for(let i=0;i<overlap;i++) {
      const p = i / overlap * Math.PI / 2;
      data[length-overlap+i] = data[length-overlap+i]*Math.cos(p)+data[i]*Math.sin(p);
    }
  }
  return buffer;
}
function createChannel(id) {
  const source = context.createBufferSource();
  source.buffer = createBuffer(id); source.loop = true; source.loopStart = .1;
  const gain = context.createGain(); gain.gain.value = 0;
  source.connect(gain).connect(compressor); source.start();
  channels.set(id, {source,gain});
}
function setupAudio() {
  if (context) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) throw new Error('unsupported');
  context = new AudioContextClass();
  compressor = context.createDynamicsCompressor(); compressor.threshold.value = -15; compressor.ratio.value = 5;
  masterGain = context.createGain(); masterGain.gain.value = Number($('master').value)/100;
  timerGain = context.createGain();
  compressor.connect(masterGain).connect(timerGain).connect(context.destination);
  context.onstatechange = () => {
    if (playing && context.state !== 'running') tell('Âm thanh đang bị trình duyệt tạm ngưng. Nhấn Tạm dừng rồi Phát để tiếp tục.');
  };
  updateMix();
}
function scheduleTimer() {
  timerGain.gain.cancelScheduledValues(context.currentTime);
  const initialGain = remainingSeconds === null ? 1 : Math.min(1, remainingSeconds / 30);
  timerGain.gain.setValueAtTime(initialGain, context.currentTime);
  deadline = remainingSeconds === null ? null : context.currentTime + remainingSeconds;
  if (deadline !== null) {
    if (remainingSeconds > 30) timerGain.gain.setValueAtTime(1, deadline - 30);
    timerGain.gain.linearRampToValueAtTime(0, deadline);
  }
}
function updatePlayer() {
  document.body.classList.toggle('is-playing', playing);
  $('play').textContent = playing ? 'Tạm dừng' : 'Phát âm thanh';
  $('play-title').textContent = playing ? 'Cứ thả lỏng thôi…' : 'Sẵn sàng thả lỏng';
}
async function pause() {
  if (deadline !== null) remainingSeconds = Math.max(0, deadline-context.currentTime);
  playing = false; deadline = null;
  if (customAudio) customAudio.pause();
  await context.suspend(); updatePlayer();
}
$('play').onclick = async () => {
  if (busy) return;
  busy = true; $('play').disabled = true;
  try {
    if (playing) { await pause(); return; }
    if (!Object.values(levels).some(v=>v>0) && !customAudio) { tell('Chọn ít nhất một âm thanh hoặc mở file của bạn.'); return; }
    setupAudio(); await context.resume();
    if (remainingSeconds !== null && remainingSeconds <= 0) remainingSeconds = Number($('timer').value)*60 || null;
    scheduleTimer();
    if (customAudio) await customAudio.play();
    playing = true; updatePlayer(); tell('');
  } catch { if(context) await context.suspend(); tell('Không thể phát âm thanh. Hãy thử lại bằng Chrome, Edge hoặc Safari mới.'); }
  finally { busy = false; $('play').disabled = false; }
};
$('master').oninput = () => {
  $('master-value').textContent = `${$('master').value}%`;
  if (masterGain) masterGain.gain.setTargetAtTime(Number($('master').value)/100, context.currentTime, .1);
};
$('timer').onchange = () => {
  remainingSeconds = Number($('timer').value)*60 || null;
  if (playing) scheduleTimer();
  renderTime();
};
function renderTime() {
  const remaining = playing && deadline !== null ? deadline-context.currentTime : remainingSeconds;
  const seconds = remaining === null ? null : Math.max(0, Math.ceil(remaining));
  $('remaining').textContent = seconds === null ? '∞' : `${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;
}
setInterval(async () => {
  renderTime();
  if (playing && deadline !== null && context.currentTime >= deadline) {
    await pause(); remainingSeconds = 0; renderTime(); tell('Đã hết giờ. Chúc bạn ngủ ngon.');
  }
}, 500);
document.querySelectorAll('[data-preset]').forEach(button => button.onclick = () => {
  levels = Object.fromEntries(sounds.map(s=>[s.id,presets[button.dataset.preset][s.id] || 0]));
  updateMix(); tell(`Đã chọn bản phối ${button.textContent}.`);
});
document.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => {
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  sounds.forEach(s=>document.querySelector(`[data-id="${s.id}"]`).hidden = button.dataset.filter !== 'all' && s.group !== button.dataset.filter);
});
$('reset').onclick = () => { sounds.forEach(s=>levels[s.id]=0); removeFile(); updateMix(); tell('Đã bỏ chọn tất cả âm thanh.'); };
$('save').onclick = () => {
  try {
    const mix = {levels,master:Number($('master').value),timer:Number($('timer').value)};
    localStorage.setItem(storageKey,JSON.stringify(mix)); saved = JSON.parse(JSON.stringify(mix));
    updateMix(); tell('Đã lưu bản phối trên thiết bị này. File riêng cần được mở lại.');
  } catch { tell('Trình duyệt không cho phép lưu. Bạn vẫn có thể nghe bình thường.'); }
};
$('restore').onclick = () => {
  if (!saved || !saved.levels) return;
  sounds.forEach(s=>levels[s.id]=Math.min(100,Math.max(0,Number(saved.levels[s.id]) || 0)));
  $('master').value = Math.min(100,Math.max(0,Number(saved.master)||0)); $('master').oninput();
  const timer = String(saved.timer);
  if ([...$('timer').options].some(o=>o.value===timer)) $('timer').value=timer;
  $('timer').onchange(); updateMix(); tell('Đã mở bản phối đã lưu.');
};
function removeFile() {
  importGeneration++;
  if (customAudio) customAudio.onerror = null;
  if(customAudio) { customAudio.pause(); customAudio.removeAttribute('src'); customAudio.load(); }
  if(customSource) customSource.disconnect();
  if(customGain) customGain.disconnect();
  if(customUrl) URL.revokeObjectURL(customUrl);
  customAudio=null; customSource=null; customGain=null; customUrl=null;
  $('upload').value=''; $('custom').hidden=true;
}
$('upload').onchange = async event => {
  const file=event.target.files[0]; if(!file)return;
  removeFile();
  const generation = importGeneration;
  try {
    setupAudio();
    customUrl=URL.createObjectURL(file); customAudio=new Audio(customUrl); customAudio.loop=true;
    customAudio.onerror=()=>{
      if (generation !== importGeneration) return;
      removeFile(); updateMix(); tell('Không đọc được file này. Hãy thử file MP3 hoặc WAV.');
    };
    customSource=context.createMediaElementSource(customAudio); customGain=context.createGain();
    customGain.gain.value=Number($('custom-volume').value)/100*.6;
    customSource.connect(customGain).connect(compressor);
    $('filename').textContent=file.name; $('custom').hidden=false;
    if(playing) await customAudio.play(); else await context.suspend();
    if (generation !== importGeneration) return;
    updateMix(); tell('Đã mở file trên thiết bị của bạn.');
  } catch {
    if (generation !== importGeneration) return;
    removeFile(); updateMix(); tell('Không thể mở file. Hãy thử file MP3 hoặc WAV.');
  }
};
$('custom-volume').oninput=()=>{if(customGain)customGain.gain.setTargetAtTime(Number($('custom-volume').value)/100*.6,context.currentTime,.1)};
$('remove-file').onclick=()=>{removeFile();updateMix()};
function dim(value){document.body.classList.toggle('dimmed',value);$('undim').hidden=!value;if(value)$('undim').focus();else $('dim').focus()}
$('dim').onclick=()=>dim(true);$('undim').onclick=()=>dim(false);
document.addEventListener('keydown',event=>{if(event.key==='Escape')dim(false)});
buildCards(); renderTime();
