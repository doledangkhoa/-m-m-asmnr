# Đêm êm — Sleep Sound Mixer

Đêm êm is a lightweight ambient sound mixer for winding down before sleep. Blend nature-inspired sounds and background noise, adjust each layer independently, and let a sleep timer fade the mix out gently.

The interface supports **English and Vietnamese** and adapts to desktop and mobile screens. The application runs entirely in the browser using HTML, CSS, JavaScript, and the Web Audio API.

## Features

- **12 synthesized sounds** with independent volume controls and a shared master volume.
- **Four presets** — Rainy night, By the sea, Forest retreat, and Cozy corner.
- **Sleep timer** — 15, 30, 45, 60, 90, or 120 minutes, plus unlimited playback. Audio fades out during the final 30 seconds.
- **Pause and resume** with the remaining listening time preserved.
- **Save and load a mix** on the current device.
- **Personal audio** — open an audio file from your device, loop it, and blend it with the built-in sounds.
- **Language switch** with the selected language remembered locally.
- **Dim mode** for a quieter screen at night. Use the return button or Escape to leave dim mode.

## Sound library

| Category | Sounds |
| --- | --- |
| Nature | Gentle rain, Ocean waves, Wind in trees, Flowing stream, Crackling fire, Forest birds, Night insects |
| Background | Brown noise, Pink noise, White noise, Steady fan |
| Calm | Singing bowl |

Built-in sounds are generated locally through synthesis. Nature sounds are approximations, and the pink and brown noise textures use simplified filters. You can add your own ASMR recordings through the local audio control.

## Getting started

1. Open the website in a modern browser.
2. Choose a preset or select individual sounds.
3. Adjust the individual sliders and master volume.
4. Choose a sleep timer and press **Play sounds**.
5. Use **Save mix** to keep your settings on this device and **Load saved mix** to restore them.

Playback begins after you press Play. Start at a comfortable, low volume. A saved mix includes the built-in sound levels, master volume, and timer choice. Personal audio files must be opened again after reloading the page.

## Run locally

Clone the repository and open `index.html` in your browser.

```sh
git clone https://github.com/doledangkhoa/-m-m-asmnr.git
cd -- -m-m-asmnr
```

You can also serve the project using Python, if installed.

```sh
python -m http.server 8000
```

Then visit `http://localhost:8000`. There is no build step or dependency installation.

## Publish with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Select the **main** branch and **/(root)** folder, then save.
4. Wait for GitHub's Pages deployment to finish.

The expected address after deployment is `https://doledangkhoa.github.io/-m-m-asmnr/`. GitHub Pages must be enabled before this address becomes available.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Main page and accessible controls |
| `style.css` | Dark theme, responsive layout, and dim mode |
| `app.js` | Audio synthesis, mixing, presets, timer, saved settings, and local audio playback |
| `language.js` | English and Vietnamese interface translations and language preference |
| `.nojekyll` | Serves the project as plain static files on GitHub Pages |
| `README.md` | Project overview, usage, and deployment instructions |

## Privacy and storage

Sound generation and mixing happen on your device. Personal audio files are opened through local object URLs and are not uploaded to a server. Saved mix settings and the language preference use your browser's `localStorage`. Clearing site data removes these preferences.

Google Fonts supplies the interface fonts over the network. System fallback fonts are used when those fonts are unavailable. The application includes no analytics or account system.

## Browser behavior and limitations

Use a current browser with Web Audio API support, such as Chrome, Edge, Firefox, or Safari. Browsers require a user gesture to start audio.

The timer follows the audio context's clock. Pausing playback pauses the timer. A mobile operating system may suspend browser audio when the screen locks or the browser moves into the background, so check playback on your device before relying on an overnight session. Local audio format support also depends on the browser; MP3 and WAV are good starting points.

## Development checks

JavaScript syntax can be checked with Node.js.

```sh
node --check app.js
node --check language.js
```

When changing the application, also check playback, pause/resume, preset changes, saved mix restoration, language switching, local audio loading, and the layout on narrow screens.
