# Fenton Labs

A small Three.js gallery of generative sketches. Scroll to fade between them.

## Local development

Use Node.js 24 LTS and npm. Your GitHub account needs read access to the `fenton-labs/3xperiments-utils` submodule.

```sh
git submodule update --init
npm install
npm run dev
```

Open `http://localhost:5173/website/`. To check the production build locally, run `npm run build` followed by `npm run preview` and open `http://localhost:4173/website/`.

## Themes

The site UI palettes live in the `themes` object in `src/themes.js`. Each theme has five colors: `background`, `surface`, `text`, `accent`, and `highlight`. Add another named object with all five colors; `src/themes.css` derives the UI's other shades from them. Select a theme by changing the `data-theme` attribute on the `<html>` element in `index.html`. Changing it at runtime also updates the browser's theme color; unknown names fall back to Synthwave. The HTML theme-color value is the default fallback before JavaScript runs. Themes are intended for dark palettes.

Themes affect the surrounding UI, not the colors inside the independent WebGL sketches. The black in the text mask controls opacity rather than the visible theme color.

## Sketches

Each sketch in `src/sketches/` has a Chromaton-style `_main_.js` class and `_settings_.js`. It adds objects through `env.addScene()`, updates through `animate(effectController)` with `effectController.time` in milliseconds, and releases its resources in `cleanup()`. After the first user gesture grants microphone access, `effectController` also carries the page's shared `audioContext` and a per-sketch `audioUtil` (configured from the sketch's `audio` settings block); both are `undefined` until then. The shared `RendererUtil` gives each sketch its own scene and camera on the gallery's single WebGL renderer. The sketches use `renderer.orbitControls: false` in their settings so touch gestures scroll the page.

Choose and order sketches in `src/sketches.json`: each entry's `id` is the sketch directory name and `name` is its caption. Add, remove, or reorder entries to change the gallery; it must contain at least one. Each selected `_main_.js` must export exactly one sketch constructor, and `_settings_.js` must default-export its settings. New sketch directories matching this convention are discovered automatically. The scroll distance grows with the number of transitions; a single sketch needs no scrolling.

The gallery renders sketches offscreen and crossfades them before a single shared postprocessing pipeline. Between fades, each sketch stays fully visible for a stretch of scrolling; this is based on scroll position rather than elapsed time. Each sketch's `post` settings are its effect preset; parameters and effect wetness transition with the scroll. The gallery keeps scene-dependent `focus` and `ssaa` processing per sketch. Click or tap the artwork for a short glitch; scrolling can also trigger occasional glitches. Interactive controls are excluded, and glitches are disabled for reduced motion.

Glitch controls live in `GLITCH` in `src/main.js`, not in individual sketch presets. `dtSize` is the resolution of the glitch's displacement texture, `amount` controls RGB shift and noise, and `columnSize` controls the width of its distortion bands. Click and scroll strength, duration, chance, and cooldown are configured there too.

Standalone sketches continue to use their existing per-sketch postprocessing by default. The shared-pipeline opt-in is described in the 3x utilities README. Since the shared effects process the combined image, temporal effects such as RGB delay share their history during transitions.

## Mobile and home screen

The gallery uses native document scrolling, so mobile browsers can collapse their browser controls as you scroll. Its fixed canvas follows the dynamic viewport, with a viewport-height fallback for older browsers. Browser chrome behavior varies by browser and device; installation is not required.

The web app manifest requests fullscreen when the site is launched from the home screen. Browsers and operating systems may instead use standalone display or retain some system UI. On iOS, use Safari's Share menu and choose **Add to Home Screen**; iOS does not support the Fullscreen API on iPhone. The manifest and icon URLs are relative to the deployed site, including the `/website/` GitHub Pages base. The supplied SVG icon is used by browsers that support it; iOS may use a generated home-screen thumbnail because it requires a raster Apple touch icon. This site does not provide offline support.

## Deployment

In the GitHub repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**. Add the `UTILS_READ_TOKEN` Actions repository secret with a fine-grained GitHub token that has read-only **Contents** access to `fenton-labs/3xperiments-utils`. The workflow checks out the exact utilities commit recorded by the submodule. A push to `main` builds and publishes `dist/`. Check the **Deploy to GitHub Pages** workflow in the Actions tab for the deployment status.

The site is published at [fenton-labs.github.io/website/](https://fenton-labs.github.io/website/). Vite uses `/website/` as its base path.
