export function resolveSketches(manifest, sketchModules, settingsModules) {
  if (!Array.isArray(manifest) || manifest.length === 0) {
    throw new Error('The sketch manifest must contain at least one sketch.');
  }

  return manifest.map((entry, index) => {
    if (!entry || typeof entry.id !== 'string' || !/^[\w-]+$/.test(entry.id) ||
        typeof entry.name !== 'string' || !entry.name.trim()) {
      throw new Error(`Invalid sketch manifest entry at index ${index}: expected an id and name.`);
    }

    const sketchModule = sketchModules[`./sketches/${entry.id}/_main_.js`];
    const settingsModule = settingsModules[`./sketches/${entry.id}/_settings_.js`];
    if (!sketchModule || !settingsModule?.default) {
      throw new Error(`Sketch "${entry.id}" must have a _main_.js and default-exported _settings_.js.`);
    }

    const constructors = Object.values(sketchModule).filter(value => typeof value === 'function');
    if (constructors.length !== 1) {
      throw new Error(`Sketch "${entry.id}" must export exactly one sketch constructor.`);
    }

    return { name: entry.name, Sketch: constructors[0], settings: settingsModule.default };
  });
}

export function getTransition(progress, count) {
  if (count === 1) return { index: 0, progress: 0 };
  const position = Math.max(0, Math.min(1, progress)) * (count - 1);
  const index = Math.min(Math.floor(position), count - 2);
  return { index, progress: position - index };
}

// Keep each endpoint fully visible for a quarter of its transition segment.
const HOLD_FRACTION = 0.25;

export function getBlend(progress) {
  return Math.max(0, Math.min(1, (progress - HOLD_FRACTION) / (1 - 2 * HOLD_FRACTION)));
}
