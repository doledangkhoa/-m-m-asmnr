'use strict';

(() => {
  const clips = sounds.filter(s => s.file);
  const download = $('download');
  let count = 0, cache, working = false, error = null, prompt;
  function render() {
    $('offline-info').textContent = error ? t(error) : !cache ? t('check') :
      count + '/' + clips.length + ' ' + t('progress');
    download.disabled = !cache || working || count === clips.length;
    download.textContent = working ? count + '/' + clips.length : t(count === clips.length ? 'done' : 'download');
    download.hidden = error === 'unavailable';
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
    $('install').hidden = false;
    $('install-tip').hidden = true;
  });
  $('install').onclick = async () => {
    if (!prompt) return;
    await prompt.prompt();
    prompt = null;
    $('install').hidden = true;
    $('install-tip').hidden = false;
  };
  window.addEventListener('appinstalled', () => $('install-tip').hidden = true);
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('install-tip').hidden = true;

  async function recount() {
    const keys = new Set((await cache.keys()).map(request => request.url));
    count = clips.filter(s => keys.has(new URL(s.file, document.baseURI).href)).length;
    render();
  }
  download.onclick = async () => {
    if (!cache || working) return;
    working = true;
    error = null;
    render();
    try {
      await recount();
      for (const sound of clips) {
        if (await cache.match(sound.file)) continue;
        const response = await fetch(sound.file, {signal:AbortSignal.timeout(45000)});
        if (!response.ok || response.url !== new URL(sound.file, document.baseURI).href)
          throw Error('Recording update unavailable');
        if (!await cache.match(sound.file)) await cache.put(sound.file, response);
        count++;
        render();
      }
    } catch { error = 'retry'; }
    finally {
      working = false;
      render();
    }
  };
  $('offline').ontoggle = () => {
    if ($('offline').open && cache && !working) recount().catch(() => { error = 'retry'; render(); });
  };
  document.addEventListener('languagechange', render);
  render();
  (async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_,reject) => setTimeout(() => reject(Error('Offline setup timed out')), 30000))
      ]);
      cache = await caches.open('dem-em:' + registration.scope + 'recordings');
      await recount();
    } catch { error = 'unavailable'; render(); }
  })();
})();
