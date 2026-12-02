import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sectorTitle,sectorTask,sectorFace} from '../lib/wheel-sectors';

// The owner's rule: every wheel sector carries a question or a task, and the
// points are a bonus on top of it. A sector authored with nothing but a number
// must never reach the room as "1" or "2".

test('a sector authored with only a number still reads as a mission', () => {
  const sector = {label: '3', kind: 'prize', points: 200};
  assert.equal(sectorTitle(sector, true), 'نجمة مشاركة');
  assert.equal(sectorTitle(sector, false), 'Participation star');
  assert.match(sectorTask(sector, true), /شارك معلومة/);
  assert.match(sectorTask(sector, false), /Share one insight/);
  assert.doesNotMatch(sectorFace(sector, true), /^\s*\d+\s*$/);
});

test('the sector question is its title and task', () => {
  const sector = {label: '2', kind: 'question', questions: [{prompt: 'ما أول خطوة في عملية البيع؟', type: 'Quiz'}]};
  assert.equal(sectorTitle(sector, true), 'ما أول خطوة في عملية البيع؟');
  assert.equal(sectorTask(sector, true), 'ما أول خطوة في عملية البيع؟');
});

test('authored task text wins over the kind default', () => {
  const sector = {label: 'تحدّي الشرح', kind: 'penalty', points: -100, detail: 'اشرح مصطلحًا في جملة'};
  assert.equal(sectorTitle(sector, true), 'تحدّي الشرح');
  assert.equal(sectorTask(sector, true), 'اشرح مصطلحًا في جملة');
});

test('an empty sector still carries a task, never points alone', () => {
  for (const kind of ['question', 'prize', 'penalty', 'mystery', 'challenge', '']) {
    for (const ar of [true, false]) {
      const title = sectorTitle({kind}, ar);
      const task = sectorTask({kind}, ar);
      assert.ok(title.trim().length > 0, `title for ${kind}/${ar}`);
      assert.ok(task.trim().length > 0, `task for ${kind}/${ar}`);
      assert.doesNotMatch(title, /^\s*\d+\s*$/);
    }
  }
});

test('Arabic-Indic and Latin digits are both treated as a bare number', () => {
  assert.equal(sectorTitle({label: '٤', kind: 'challenge'}, true), 'مهمة تطبيقية');
  assert.equal(sectorTitle({label: ' 4 ', kind: 'challenge'}, false), 'Practical task');
});
