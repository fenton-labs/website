import { MathUtils, WebGLRenderer } from 'three';
import { RendererUtil } from '../shared/3x-utils/lib/util-renderer.js';
import { Crossfade } from './crossfade.js';
import { PostprocessingTransition } from './postprocessing-transition.js';
import { AudioUtil } from '../shared/3x-utils/lib/util-audio.js';

import manifest from './sketches.json';
import { getBlend, getTransition, resolveSketches } from './gallery-sequence.js';
import { setupThemes } from './themes.js';
import './styles.css';

const sketchDefinitions = resolveSketches(
  manifest,
  import.meta.glob('./sketches/*/_main_.js', { eager: true }),
  import.meta.glob('./sketches/*/_settings_.js', { eager: true }),
);

// Shared across sketches; dtSize controls the glitch displacement texture resolution.
const GLITCH = {
  dtSize: 256,
  amount: 0.01,
  columnSize: 0.025,
  clickStrength: 0.8,
  clickDuration: 220,
  scrollStrength: 0.8,
  scrollDuration: 120,
  scrollChance: 0.25,
  scrollCooldown: 300,
};

setupThemes();
setupAboutPanel();
startGallery(document.querySelector('#artwork'));

function setupAboutPanel() {
  const button = document.querySelector('.about-button');
  const panel = document.querySelector('#about');

  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
  });
}

function startGallery(canvas) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) {
    document.querySelector('.artwork-fallback').hidden = false;
    return;
  }

  const gallery = document.querySelector('.gallery');
  const galleryHeight = 100 + (sketchDefinitions.length - 1) * 140;
  gallery.style.setProperty('--gallery-height-vh', `${galleryHeight}vh`);
  gallery.style.setProperty('--gallery-height-dvh', `${galleryHeight}dvh`);

  // The gallery owns the WebGL context. Each sketch gets its own scene and camera.
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const sketches = sketchDefinitions.map(({ name, Sketch, settings }) => ({
    name,
    settings,
    sketch: new Sketch(new RendererUtil(settings, { renderer, sharedPostprocessing: true })),
    time: 0,
  }));
  const crossfade = new Crossfade(renderer);
  const postprocessing = new PostprocessingTransition(renderer, sketches.map(entry => entry.settings), GLITCH);

  // One AudioContext for the page; each sketch gets its own AudioUtil built from
  // the `audio` block in its own settings. Created on first user gesture so the
  // context starts in the running state (browser autoplay policy).
  const audio = { context: null, stream: null };

  async function initAudio() {
    if (audio.context) return;
    audio.context = new AudioContext();
    try {
      if (audio.context.state === 'suspended') await audio.context.resume();
      audio.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      console.warn('Audio input unavailable; sketches run without audio.', error);
      return;
    }
    for (const entry of sketches) {
      const config = { audio: { ...entry.settings.audio, context: audio.context } };
      entry.audioUtil = new AudioUtil(config);
      entry.audioUtil.loadStream(audio.stream, config);
    }
    requestFrame();
  }

  const label = document.querySelector('#sketch-name');
  const scrollStatus = document.querySelector('.scroll-status');
  const scrollHint = document.querySelector('.scroll-hint');
  const scrollProgress = document.querySelector('.scroll-progress');
  const scrollPercent = document.querySelector('.scroll-percent');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frameId;
  let previousTime;
  let activePair = -1;
  let lastScrollGlitch = -Infinity;
  let clickGlitchUntil = 0;
  scrollStatus.hidden = sketches.length === 1;

  function render(now) {
    frameId = undefined;
    // Use milliseconds for the sketch clocks and cap the step after a slow frame.
    const delta = reducedMotion.matches || previousTime === undefined
      ? 0
      : Math.min(now - previousTime, 50);
    previousTime = now;

    const progress = getScrollProgress();
    const transition = getTransition(progress, sketches.length);
    const blend = getBlend(transition.progress);
    renderSketches(transition.index, blend, delta, now);
    updateCaption(progress, transition, blend);

    // With reduced motion, scroll and resize events still request a frame.
    if (!reducedMotion.matches) requestFrame();
  }

  function getScrollProgress() {
    // Derive progress from the current scroll position so it tracks in either direction.
    const root = document.documentElement;
    const scrollRange = root.scrollHeight - root.clientHeight;
    return MathUtils.clamp(window.scrollY / Math.max(1, scrollRange), 0, 1);
  }

  function renderSketches(index, blend, delta, now) {
    const first = sketches[index];
    const second = sketches[Math.min(index + 1, sketches.length - 1)];
    if (activePair !== index) {
      postprocessing.setPresets(first.settings, second.settings);
      activePair = index;
    }

    // Each sketch keeps its own elapsed time. A hidden sketch resumes from where it paused.
    if (blend < 1) {
      first.time += delta;
      first.audioUtil?.update();
      first.sketch.animate({ time: first.time, audioContext: audio.context, audioUtil: first.audioUtil });
    }
    if (blend > 0) {
      second.time += delta;
      if (second !== first) second.audioUtil?.update();
      second.sketch.animate({ time: second.time, audioContext: audio.context, audioUtil: second.audioUtil });
    }

    let texture;
    if (blend === 0) {
      texture = first.sketch.env.render(crossfade.targetA);
    } else if (blend === 1) {
      texture = second.sketch.env.render(crossfade.targetB);
    } else {
      // Only the overlap needs two scene renders and a full-screen blend.
      const texture1 = first.sketch.env.render(crossfade.targetA);
      const texture2 = second.sketch.env.render(crossfade.targetB);
      texture = crossfade.render(texture1, texture2, blend, crossfade.output);
    }
    postprocessing.render(texture, blend, now, reducedMotion.matches);
  }

  function updateCaption(progress, transition, blend) {
    // Show the transition label around the middle of the fade.
    let name = 'Transition';
    if (transition.progress < 0.42) name = sketches[transition.index].name;
    if (transition.progress > 0.58) name = sketches[transition.index + 1].name;
    if (label.textContent !== name) label.textContent = name;

    const hint = transition.index === sketches.length - 2 && blend === 1
      ? 'Scroll back to revisit'
      : 'Scroll to explore';
    if (scrollHint.textContent !== hint) scrollHint.textContent = hint;

    const percent = Math.round(progress * 100);
    if (scrollProgress.value !== percent) {
      scrollProgress.value = percent;
      scrollPercent.textContent = `${percent}%`;
    }
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    // Limit the drawing buffer size on high-density displays.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(width, height, false);
    crossfade.resize(canvas.width, canvas.height);
    postprocessing.resize(width, height);
    for (const { sketch } of sketches) {
      sketch.env.resize(width, height);
      sketch.resize?.(width, height);
    }
    requestFrame();
  }

  function requestFrame() {
    if (frameId === undefined && !document.hidden) {
      frameId = window.requestAnimationFrame(render);
    }
  }

  function resetAnimation() {
    window.cancelAnimationFrame(frameId);
    frameId = undefined;
    // Start the next frame with a fresh timestamp after a visibility or motion change.
    previousTime = undefined;
    requestFrame();
  }

  function disposeGallery(event) {
    // Keep the gallery alive when the browser caches the page for Back or Forward.
    if (event.persisted) return;

    listeners.abort();
    canvasResizeObserver?.disconnect();
    window.cancelAnimationFrame(frameId);
    for (const { sketch } of sketches) {
      sketch.cleanup();
      sketch.env.dispose();
    }
    crossfade.dispose();
    postprocessing.dispose();
    renderer.dispose();
    audio.stream?.getTracks().forEach(track => track.stop());
    audio.context?.close();
  }

  // Use one signal so teardown removes all of the gallery's event listeners.
  const listeners = new AbortController();
  const { signal } = listeners;
  // Dynamic viewport units can change as mobile browser chrome expands or collapses.
  const canvasResizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
  canvasResizeObserver?.observe(canvas);
  document.addEventListener('click', event => {
    if (reducedMotion.matches || event.button !== 0 ||
        event.target.closest('button, a, input, select, textarea, [role="button"], [contenteditable="true"]')) return;
    const now = performance.now();
    clickGlitchUntil = now + GLITCH.clickDuration;
    postprocessing.triggerGlitch(GLITCH.clickStrength, GLITCH.clickDuration, now);
    requestFrame();
  }, { signal });
  window.addEventListener('scroll', () => {
    const now = performance.now();
    if (!reducedMotion.matches && now >= clickGlitchUntil && now - lastScrollGlitch >= GLITCH.scrollCooldown && Math.random() < GLITCH.scrollChance) {
      lastScrollGlitch = now;
      postprocessing.triggerGlitch(GLITCH.scrollStrength, GLITCH.scrollDuration, now);
    }
    requestFrame();
  }, { passive: true, signal });
  window.addEventListener('pointerdown', initAudio, { signal });
  window.addEventListener('keydown', initAudio, { signal });
  window.addEventListener('resize', resize, { signal });
  document.addEventListener('visibilitychange', resetAnimation, { signal });
  reducedMotion.addEventListener('change', resetAnimation, { signal });
  window.addEventListener('pagehide', disposeGallery, { signal });
  resize();
}
