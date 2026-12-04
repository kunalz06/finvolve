import test from 'node:test';
import assert from 'node:assert/strict';
import { chapterAt, motionMode, sceneOffset, scrollFraction } from '../src/app/dev/services/motion.mjs';

test('chapter follows the reading line in either scroll direction', () => {
  const line = 400;
  assert.equal(chapterAt([401, 850, 1300], line), 0);
  assert.equal(chapterAt([-200, 400, 850], line), 1);
  assert.equal(chapterAt([-900, -250, 399], line), 2);
  assert.equal(chapterAt([-200, 401, 850], line), 0);
});

test('scroll progress is bounded, including a collapsed range', () => {
  assert.equal(scrollFraction(80, 100, 500), 0);
  assert.equal(scrollFraction(300, 100, 500), 0.5);
  assert.equal(scrollFraction(900, 100, 500), 1);
  assert.equal(scrollFraction(100, 100, 100), 0);
});

test('reduced motion overrides screen size; compact layouts keep lightweight motion', () => {
  assert.equal(motionMode(true, true), 'static');
  assert.equal(motionMode(true, false), 'static');
  assert.equal(motionMode(false, false), 'compact');
  assert.equal(motionMode(false, true), 'full');
});

test('scene motion crosses zero at the reading line and stays bounded', () => {
  assert.equal(sceneOffset(-800, 800), -24);
  assert.equal(sceneOffset(400, 800), 0);
  assert.equal(sceneOffset(1600, 800), 24);
  assert.equal(sceneOffset(400, 800, 0), 0);
});
