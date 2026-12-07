import { MathUtils, WebGLRenderer } from 'three';
import { RendererUtil } from '../shared/3x-utils/lib/util-renderer.js';
import { Crossfade } from './crossfade.js';
import { PostprocessingTransition } from './postprocessing-transition.js';

import { starField } from './sketches/particle-field/_main_.js';
import starSettings from './sketches/particle-field/_settings_.js';

import { WireKnot } from './sketches/wire-knot/_main_.js';
import sketch1Settings from './sketches/wire-knot/_settings_.js';

import { miniCosmicCruise } from './sketches/mini_cosmic_cruise/_main_.js';
import cosmicSettings from './sketches/mini_cosmic_cruise/_settings_.js';

import { setupThemes } from './themes.js';
import './styles.css';

// The fade covers the middle of the page, leaving each sketch fully visible at its end.
const FADE = .05

const FADE_START = FADE;
const FADE_END = 1 - FADE;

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

  // The gallery owns the WebGL context. Each sketch gets its own scene and camera.
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
//   const sketch1 = new WireKnot(new RendererUtil(sketch1Settings, { renderer }));
  const sketch1 = new miniCosmicCruise(new RendererUtil(cosmicSettings, { renderer, sharedPostprocessing: true }));
  const sketch2 = new starField(new RendererUtil(starSettings, { renderer, sharedPostprocessing: true }));
  const crossfade = new Crossfade(renderer);
  const postprocessing = new PostprocessingTransition(renderer, cosmicSettings, starSettings, GLITCH);

  const label = document.querySelector('#sketch-name');
  const scrollHint = document.querySelector('.scroll-hint');
  const scrollProgress = document.querySelector('.scroll-progress');
  const scrollPercent = document.querySelector('.scroll-percent');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frameId;
  let previousTime;
  let sketch1Time = 0;
  let sketch2Time = 0;
  let lastScrollGlitch = -Infinity;
  let clickGlitchUntil = 0;

  function render(now) {
    frameId = undefined;
    // Use milliseconds for the sketch clocks and cap the step after a slow frame.
    const delta = reducedMotion.matches || previousTime === undefined
      ? 0
      : Math.min(now - previousTime, 50);
    previousTime = now;

    const progress = getScrollProgress();
    const blend = MathUtils.clamp((progress - FADE_START) / (FADE_END - FADE_START), 0, 1);
    renderSketches(blend, delta, now);
    updateCaption(progress);

    // With reduced motion, scroll and resize events still request a frame.
    if (!reducedMotion.matches) requestFrame();
  }

  function getScrollProgress() {
    // Derive progress from the current scroll position so it tracks in either direction.
    const root = document.documentElement;
    const scrollRange = root.scrollHeight - root.clientHeight;
    return MathUtils.clamp(window.scrollY / Math.max(1, scrollRange), 0, 1);
  }

  function renderSketches(blend, delta, now) {
    // Each sketch keeps its own elapsed time. A hidden sketch resumes from where it paused.
    if (blend < 1) {
      sketch1Time += delta;
      sketch1.animate({ time: sketch1Time });
    }
    if (blend > 0) {
      sketch2Time += delta;
      sketch2.animate({ time: sketch2Time });
    }

    let texture;
    if (blend === 0) {
      texture = sketch1.env.render(crossfade.targetA);
    } else if (blend === 1) {
      texture = sketch2.env.render(crossfade.targetB);
    } else {
      // Only the overlap needs two scene renders and a full-screen blend.
      const texture1 = sketch1.env.render(crossfade.targetA);
      const texture2 = sketch2.env.render(crossfade.targetB);
      texture = crossfade.render(texture1, texture2, blend, crossfade.output);
    }
    postprocessing.render(texture, blend, now, reducedMotion.matches);
  }

  function updateCaption(progress) {
    // Show the transition label around the middle of the fade.
    let name = 'Transition';
    if (progress < 0.42) name = 'Cosmic Cruise';
    if (progress > 0.58) name = 'Particle Field';
    if (label.textContent !== name) label.textContent = name;

    const hint = progress >= FADE_END ? 'Scroll back to revisit' : 'Scroll to explore';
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
    sketch1.env.resize(width, height);
    sketch2.env.resize(width, height);
    sketch2.resize(width, height);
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
    sketch1.cleanup();
    sketch2.cleanup();
    sketch1.env.dispose();
    sketch2.env.dispose();
    crossfade.dispose();
    postprocessing.dispose();
    renderer.dispose();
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
  window.addEventListener('resize', resize, { signal });
  document.addEventListener('visibilitychange', resetAnimation, { signal });
  reducedMotion.addEventListener('change', resetAnimation, { signal });
  window.addEventListener('pagehide', disposeGallery, { signal });
  resize();
}
