import { SharedPostProcessing } from '../shared/3x-utils/lib/util-shared-postprocessing.js';

export function collectPostEffects(settings) {
  const effects = {};
  for (const preset of settings) {
    for (const [name, config] of Object.entries(preset.post ?? {})) {
      if (!config || config.enabled === false) continue;
      const previousSize = effects[name]?.dtSize ?? 0;
      const size = typeof config.dtSize === 'number' && Number.isFinite(config.dtSize)
        ? config.dtSize
        : 64;
      effects[name] = { dtSize: Math.max(previousSize, size) };
    }
  }
  return effects;
}

// The gallery owns one pipeline; each sketch supplies its own effect preset.
export class PostprocessingTransition {
  constructor(renderer, settings, glitch = {}) {
    // Allocate the union once so transitions retain their shared effect history.
    const effects = collectPostEffects(settings);
    this.pipeline = new SharedPostProcessing(renderer, effects, effects, { glitch });
  }

  setPresets(firstSettings, secondSettings) {
    this.pipeline.presetA = firstSettings;
    this.pipeline.presetB = secondSettings;
  }

  render(texture, progress, now, reducedMotion) {
    this.pipeline.setReducedMotion(reducedMotion);
    this.pipeline.setProgress(progress);
    this.pipeline.render(texture, now);
  }

  triggerGlitch(strength, duration, now) {
    this.pipeline.triggerGlitch(strength, duration, now);
  }

  resize(width, height) {
    this.pipeline.resize(width, height);
  }

  dispose() {
    this.pipeline.dispose();
  }
}