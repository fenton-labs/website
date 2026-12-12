import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { getBlend, getTransition, resolveSketches } from './gallery-sequence.js';
import { collectPostEffects } from './postprocessing-transition.js';

class First {}
class Second {}
const modules = {
  './sketches/first/_main_.js': { First },
  './sketches/second/_main_.js': { Second },
};
const settings = {
  './sketches/first/_settings_.js': { default: { post: {} } },
  './sketches/second/_settings_.js': { default: { post: { bloom: true } } },
};

test('resolves sketches in manifest order, including repeated entries', () => {
  const sketches = resolveSketches([
    { id: 'second', name: 'Second' },
    { id: 'first', name: 'First' },
    { id: 'second', name: 'Again' },
  ], modules, settings);
  assert.deepEqual(sketches.map(({ name, Sketch }) => [name, Sketch]), [
    ['Second', Second], ['First', First], ['Again', Second],
  ]);
  assert.equal(sketches[0].settings, settings['./sketches/second/_settings_.js'].default);
});

test('reports invalid manifests and sketch modules', () => {
  assert.throws(() => resolveSketches([], modules, settings), /at least one/);
  assert.throws(() => resolveSketches([{ id: '../first', name: 'First' }], modules, settings), /Invalid/);
  assert.throws(() => resolveSketches([{ id: 'missing', name: 'Missing' }], modules, settings), /missing/);
  assert.throws(() => resolveSketches([{ id: 'first', name: 'First' }], {
    './sketches/first/_main_.js': { First, Second },
  }, settings), /exactly one/);
});

test('maps scroll positions to adjacent pairs and handles a single sketch', () => {
  assert.deepEqual(getTransition(0.7, 1), { index: 0, progress: 0 });
  assert.deepEqual(getTransition(0.5, 2), { index: 0, progress: 0.5 });
  assert.deepEqual(getTransition(0, 3), { index: 0, progress: 0 });
  assert.deepEqual(getTransition(0.25, 3), { index: 0, progress: 0.5 });
  assert.deepEqual(getTransition(0.5, 3), { index: 1, progress: 0 });
  assert.deepEqual(getTransition(0.75, 3), { index: 1, progress: 0.5 });
  assert.deepEqual(getTransition(1, 3), { index: 1, progress: 1 });
  assert.deepEqual(getTransition(-1, 3), { index: 0, progress: 0 });
  assert.deepEqual(getTransition(2, 3), { index: 1, progress: 1 });
  assert.deepEqual(getTransition(0.5, 4), { index: 1, progress: 0.5 });
});

test('holds the middle sketch fully visible between crossfades', () => {
  const before = getTransition(0.25, 3);
  const enteringHold = getTransition(0.375, 3);
  const boundary = getTransition(0.5, 3);
  const leavingHold = getTransition(0.625, 3);
  const after = getTransition(0.75, 3);

  assert.equal(getBlend(before.progress), 0.5);
  assert.deepEqual([enteringHold.index, getBlend(enteringHold.progress)], [0, 1]);
  assert.deepEqual([boundary.index, getBlend(boundary.progress)], [1, 0]);
  assert.deepEqual([leavingHold.index, getBlend(leavingHold.progress)], [1, 0]);
  assert.equal(getBlend(after.progress), 0.5);
  assert.equal(getBlend(getTransition(0.7, 1).progress), 0);
});

test('allocates effects from every preset and the largest displacement map', () => {
  const effects = collectPostEffects([
    { post: { bloom: true, glitch: { dtSize: 32 }, crt: { enabled: false } } },
    { post: { rgbDelay: {}, glitch: { dtSize: 256 } } },
    { post: { glitch: { dtSize: 128 } } },
  ]);
  assert.deepEqual(Object.keys(effects).sort(), ['bloom', 'glitch', 'rgbDelay']);
  assert.equal(effects.glitch.dtSize, 256);
});
