# Đêm êm

[Open the sleep sound mixer](https://doledangkhoa.github.io/-m-m-asmnr/)

Đêm êm is a quiet corner for the end of the day. Layer rain on a window with the hum of a train, turn down the train until it sits behind the rain, then save the mix for tomorrow. The interface is available in **Vietnamese and English**.

## Start listening

1. Press **Play sounds** to start with **Distant rain** and a little brown noise. Browse 22 presets by sound count or search the library in either language. Vietnamese search also works without diacritics.
2. Adjust each slider and start with a low master volume. Tap a sound to mute it and tap again to restore its last level. **Selected** shows just the active library sounds.
3. Choose 15, 30, 45, 60, 90 or 120 minutes, or **No limit**. Press **Play sounds**. Pausing keeps the remaining time.
4. Use **Save mix** to name a combination. Open **Saved** to load or delete it. You can undo the last deletion until you reload the page.

### Listen for the foreground

Each of the 22 presets brings a different sound forward. **Distant rain** has a fine patter, **Slow surf** swells and recedes, and **Quiet creek** follows individual eddies. **Night piano** pairs a low left-hand note with a quieter answering phrase over vinyl. **Midnight forest** brings insects and distant frogs forward instead of running water.

The player lists the two highest volume settings first. Some close sounds sit slightly left or right in stereo, including the pages and pencil in **Midnight bookshop**. All layers remain audible in mono.

Two new quiet mixes avoid percussion and foreground speech. **Stillwater dusk** floats a soft sustained chord over water against a hull and a trace of snowfall. **Before dawn** uses a low drone, a bamboo grove and a distant creek. These are listening options, not a treatment or a promise of falling asleep sooner.

### Layered presets

Choose **5–8 sounds** to browse eight fuller scenes. Switching groups leaves the current mix playing until you pick a preset. Each scene has a lead sound and quieter details. While playing, the mixer waits for the new lead before fading out the previous scene.

| Sounds | First scene | Second scene |
| --- | --- | --- |
| 5 | **Porch rain** — drops on fabric, leaves and distant chimes | **Fireside cat** — a close purr beside the fire |
| 6 | **Moonlit bay** — harp runs over water against a hull | **Sleeper train** — paired wheel taps and a low carriage hum |
| 7 | **Creekside tent** — rain on canvas, embers and insects | **Midnight bookshop** — page turns, pencil strokes and a clock |
| 8 | **Misty valley** — bamboo flute over a distant waterfall | **Seaside cabin** — fingerpicked guitar, waves and fire |

Try **Seaside cabin** and tap **Selected** to adjust all eight sounds individually. Tap **Selected** again to add sounds from the full library. The group sizes describe the presets only. Choose **2–4 sounds** to return to the fourteen smaller presets.

### Tone and timing

**Soften treble** reduces high frequencies across the mix. Move it right to soften a hiss or left to restore detail. The default is 65%. The mixer also reduces short peaks in built-in sounds before playback.

**Sleep mode** fades in for eight seconds, dims the page after ten seconds and fades out over the last two minutes. Standard playback fades in over three seconds and fades out over the final 30 seconds. With no time limit, playback continues until you pause it. Use **Back to mixer** or Escape to leave the dimmed view.

## Sound library

The mixer has **59 sounds**. It loads 44 original recordings and three longer mixes on demand. The browser generates the other 12 sounds on the device.

| Category | Count | Examples |
| --- | ---: | --- |
| Weather | 11 | Distant rain, gentle rain, tin roof rain, distant thunder, snowfall |
| Nature | 13 | Slow surf, woodland creek, ocean waves, bamboo grove, crackling fire, night insects |
| ASMR | 8 | Turning pages, fingernail taps, brushing hair, pencil writing, whispers |
| Places | 7 | Library, coffee shop, Japanese train, airplane cabin |
| Home | 8 | Mechanical keys, wind chimes, vinyl crackle, making tea |
| Noise | 4 | Brown, pink and white noise, fan |
| Music | 8 | Piano, guitar, music box, meditation, singing bowl, harp, flute, drone |

See [recording credits](AUDIO.md) for the original Freesound links, creators and CC0 dedication. Playback blends the edges of each built-in loop. Instrumental sounds use synthesized tones and vary between sessions.

## Personal audio and privacy

Open **Add your own audio → Choose audio file** to loop a local file alongside the mix. The button follows the site's language. The system file dialog follows your device settings. MP3 and WAV are good starting points.

Personal audio stays on the device. Reopen it after reloading the page. Saved mixes contain library levels, master volume, treble reduction, timer and Sleep mode settings. Earlier mixes appear under **Saved** and use your current treble setting. Settings use local storage in the current browser. Clearing site data removes the settings and downloaded audio.

The app has no accounts or analytics. It serves its own fonts under the SIL Open Font License. See the [DM Sans license](fonts/dm-sans-LICENSE.txt) and [Playfair Display license](fonts/playfair-display-LICENSE.txt).

## Offline listening and installation

Open **Offline listening and installation** below the timer while online. The service worker stores the app files and recordings as they play. Select **Download library** to cache the entire collection, about 30 MB. Wait for the confirmation that all 59 sounds are available before disconnecting. If you previously downloaded the library, use the same button to fetch only the missing tracks.

Use the install button when available or choose **Add to Home Screen** in the browser menu. In Safari on iPhone, open the Share menu. Offline access requires HTTPS or localhost and available browser storage.

## Playback on phones

For a quiet built-in speaker, switch on **Phone speaker boost** above **Soften treble**. The player shows **Volume · Boost** while it is active. Start with the master volume low. The boost fades in, reduces deep bass, lifts the midrange and adds about 12 dB of gain to quiet signals before rounding off peaks. The master slider and sleep fade still control the final output.

Turn boost off before connecting headphones. This is a manual control and does not select an audio device. It resets on pause, page reload or a device change reported by the browser. Some phones do not report these changes. Boost is never saved in a mix.

The mixer requests a playback audio session where supported and exposes play, pause and stop through the Media Session API. The timer schedules its fade on the audio clock and checks the remaining time when you return. A browser or phone can still suspend playback when you switch apps or lock the screen. Test a short session on your own device before relying on background playback.

## Local development

The project uses static HTML, CSS and JavaScript. No build step or package installation is needed. Serve it over HTTP so recordings and service workers can load.

```sh
git clone https://github.com/doledangkhoa/-m-m-asmnr.git dem-em
cd dem-em
python -m http.server 8000
```

Open [localhost](http://localhost:8000/) and run the regression checks with Node.js.

```sh
node --test tests/mixer.test.mjs
```

| Files | Responsibility |
| --- | --- |
| `index.html`, `style.css`, `scene.js` | Responsive mixer, night landscape and reduced motion |
| `app.js`, `language.js` | Playback controls, saved mixes, timer, personal file picker and translations |
| `catalog.js`, `audio/` | Sound IDs, presets, bilingual names and recordings |
| `audio.js`, `synth.js`, `synth-worker.js` | Web Audio signal chain, peak control, background music synthesis and loop blending |
| `manifest.webmanifest`, `offline.js`, `sw.js` | Installation, cache status and offline delivery |

## Deployment

GitHub Pages serves the root of the `main` branch. All asset paths are relative so the site works under the repository subdirectory. When an app file changes, update `revision` in `sw.js` and the `?rev=` suffix for changed scripts and styles in `index.html`, including worker imports if needed. Give replaced MP3s a new `?take=` value in `catalog.js` so listeners can update just those tracks.
