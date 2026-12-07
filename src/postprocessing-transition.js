import { SharedPostProcessing } from '../shared/3x-utils/lib/util-shared-postprocessing.js';

// The gallery owns one pipeline; each sketch supplies its own effect preset.
export class PostprocessingTransition {
  constructor(renderer, firstSettings, secondSettings, glitch = {}) {
    this.pipeline = new SharedPostProcessing(renderer, firstSettings, secondSettings, { glitch });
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