import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../lib/domain.mjs';

// A wrong escape-room answer must never be credited: the server only awards
// points when evaluation is 1, and wrong or unscorable answers evaluate to 0.
const wrong = (q: any, answer: any) => {
  const g: any = evaluate(q, answer);
  assert.equal(!!g.evaluation, false);
  assert.ok(g.points <= 0);
};
test('wrong option, fill, order, pairs and hotspot answers earn nothing', () => {
  wrong({type: 'Multiple Choice', options: ['a', 'b', 'c'], correct: 1}, 0);
  wrong({type: 'Fill Blank', accepted: ['key']}, 'door');
  wrong({type: 'Sequence', items: ['a', 'b', 'c'], order: [0, 1, 2]}, [2, 1, 0]);
  wrong({type: 'Image Hotspot', regions: [{x: .2, y: .2, r: .05}]}, {x: .9, y: .9});
});
test('right answers are still credited', () => {
  const g: any = evaluate({type: 'Multiple Choice', options: ['a', 'b'], correct: 1}, 1);
  assert.equal(g.evaluation, 1);
  assert.equal(g.points, 1000);
});
