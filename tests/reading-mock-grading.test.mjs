import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const key = JSON.parse(readFileSync(new URL('../scripts/reading-mock-key.json', import.meta.url), 'utf8'));
const source = readFileSync(new URL('../scripts/reading-mock-grading.js', import.meta.url), 'utf8');
const fixture = [
  'TRUE', 'NOT GIVEN', 'FALSE', 'NOT GIVEN', 'FALSE', 'TRUE', 'TRUE',
  'size', 'mud', 'fishing', 'tourism', 'coral', 'earthquake',
  'F', 'C', 'B', 'D', 'E', 'G', 'A', 'D',
  'Europe', 'Mississippi', 'London', 'soft engineers', 'Los Angeles',
  'YES', 'YES', 'NO', 'NOT GIVEN', 'NOT GIVEN', 'NO',
  'B', 'A', 'D', 'B', 'D', 'C', 'A', 'D',
];
const correctAnswers = () => Object.fromEntries(fixture.map((answer, index) => [index + 1, answer]));
function loadGrader() {
  const context = vm.createContext({
    MARKING: key,
    DATA: { passages: [
      { title: 'In Deep Water', first: 1, last: 13 },
      { title: 'Keeping the water away', first: 14, last: 26 },
      { title: 'Tasmania’s Museum of Old and New Art', first: 27, last: 40 },
    ] },
  });
  vm.runInContext(source, context, { filename: 'reading-mock-grading.js' });
  return context;
}
const { gradeAnswers, estimateBand, normalizeAnswer } = loadGrader();
// Convert objects returned by the separate VM realm before strict structural checks.
const plain = value => JSON.parse(JSON.stringify(value));

test('key matches all 40 questions in this PDF, including wording-specific NOT GIVEN answers', () => {
  assert.deepEqual(key.answers, fixture);
  assert.equal(key.explanations.length, 40);
  assert.ok(key.explanations.every(text => typeof text === 'string' && text.trim()));
  assert.deepEqual(key.alternatives['22'], ['Europe', 'central Europe']);
});

test('all correct answers produce 40/40, band 9.0 and complete passage totals', () => {
  const result = gradeAnswers(correctAnswers());
  assert.equal(result.score, 40);
  assert.equal(result.total, 40);
  assert.equal(result.answered, 40);
  assert.equal(result.band, '9.0');
  assert.equal(result.rows.length, 40);
  assert.ok(result.rows.every(row => row.correct && !row.wordLimitExceeded));
  assert.deepEqual(plain(result.parts).map(part => [part.score, part.total]), [[13, 13], [13, 13], [14, 14]]);
});

test('questions 20–21 award credit for A and D in either order', () => {
  for (const [a, b] of [['A', 'D'], ['D', 'A'], [' d ', ' a ']]) {
    const result = gradeAnswers({ ...correctAnswers(), 20: a, 21: b });
    assert.equal(result.score, 40);
    assert.ok(result.rows[19].correct && result.rows[20].correct);
    assert.equal(result.rows[19].expected, 'A + D (either order)');
    assert.equal(result.rows[20].expected, 'A + D (either order)');
  }
});

test('duplicate correct letters in questions 20–21 earn only one point', () => {
  for (const letter of ['A', 'D']) {
    const result = gradeAnswers({ 20: letter, 21: letter });
    assert.equal(result.score, 1);
    assert.equal(result.answered, 2);
    assert.deepEqual(plain(result.rows.slice(19, 21)).map(row => row.correct), [true, false]);
  }
});

test('blank or wrong paired slots never consume credit for the other valid letter', () => {
  const cases = [
    ['', '', 0], [' ', '\t', 0], ['B', 'E', 0],
    ['', 'A', 1], ['', 'D', 1], ['A', '', 1], ['D', '', 1],
    ['B', 'A', 1], ['D', 'E', 1], ['A D', '', 0],
  ];
  for (const [a, b, expected] of cases) {
    const result = gradeAnswers({ 20: a, 21: b });
    assert.equal(result.score, expected, `${JSON.stringify(a)}, ${JSON.stringify(b)}`);
  }
});

test('Europe and central Europe are both accepted for question 22', () => {
  for (const value of ['Europe', 'central Europe', 'CENTRAL EUROPE', ' central\u00a0\tEurope ']) {
    const row = gradeAnswers({ 22: value }).rows[21];
    assert.equal(row.correct, true, value);
    assert.equal(row.wordLimitExceeded, false);
    assert.equal(row.expected, 'Europe / central Europe');
  }
});

test('case, surrounding quotes, Unicode and repeated whitespace do not lose marks', () => {
  const answers = {
    1: ' \ttrue\n', 2: 'NOT\t  GIVEN', 8: '“SIZE”',
    9: "'mud'", 14: 'ｆ', 22: '‘central\u00a0Europe’',
    25: '  ”SOFT   ENGINEERS“  ', 26: ' "los\nangeles" ',
    31: 'not given', 33: 'ｂ',
  };
  const result = gradeAnswers(answers);
  assert.equal(result.score, Object.keys(answers).length);
  assert.equal(result.answered, Object.keys(answers).length);
  assert.equal(normalizeAnswer(' “\tCentral\u00a0Europe\n” '), 'central europe');
});

test('word limits and spelling remain strict after formatting normalization', () => {
  const answers = {
    8: 'remarkable size', 9: 'fine mud', 10: 'fishing', 11: 'turism',
    12: 'corals', 13: 'earthquake.', 22: 'the central Europe',
    23: 'Missisippi', 24: 'London', 25: 'soft engineer', 26: 'city of Los Angeles',
  };
  const result = gradeAnswers(answers);
  assert.equal(result.score, 2);
  assert.deepEqual(plain(result.rows.filter(row => row.correct)).map(row => row.number), [10, 24]);
  assert.deepEqual(plain(result.rows.filter(row => row.wordLimitExceeded)).map(row => row.number), [8, 9, 22, 26]);
  assert.equal(gradeAnswers({ 25: 'soft-engineers' }).rows[24].wordLimitExceeded, false);
  assert.equal(gradeAnswers({ 25: 'soft-engineers' }).score, 0);
});

test('empty answers score zero and all 40 unanswered rows remain present', () => {
  const result = gradeAnswers({ 1: '', 2: '  ', 3: '\t\n', 20: '', 21: '', 22: null });
  assert.equal(result.score, 0);
  assert.equal(result.answered, 0);
  assert.equal(result.band, '< 2.5');
  assert.equal(result.rows.length, 40);
  assert.ok(result.rows.every(row => !row.correct));
  assert.deepEqual(plain(result.parts).map(part => part.score), [0, 0, 0]);
});

test('a mixed attempt reports correct totals and per-passage scores at section boundaries', () => {
  const answers = { 1: 'TRUE', 13: 'earthquake', 14: 'C', 20: 'D', 21: 'A', 26: 'los angeles', 27: 'NO', 40: 'D' };
  const result = gradeAnswers(answers);
  assert.equal(result.answered, 8);
  assert.equal(result.score, 6);
  assert.equal(result.band, '3.0');
  assert.deepEqual(plain(result.parts).map(part => part.score), [2, 3, 1]);
  assert.deepEqual(plain(result.rows.filter(row => row.correct)).map(row => row.number), [1, 13, 20, 21, 26, 40]);
});

test('band boundaries follow the approximate Academic Reading conversion at every score 0–40', () => {
  const expected = [
    '< 2.5', '< 2.5', '< 2.5', '< 2.5', '2.5', '2.5', '3.0', '3.0', '3.5', '3.5',
    '4.0', '4.0', '4.0', '4.5', '4.5', '5.0', '5.0', '5.0', '5.0',
    '5.5', '5.5', '5.5', '5.5', '6.0', '6.0', '6.0', '6.0', '6.5', '6.5', '6.5',
    '7.0', '7.0', '7.0', '7.5', '7.5', '8.0', '8.0', '8.5', '8.5', '9.0', '9.0',
  ];
  assert.equal(expected.length, 41);
  expected.forEach((band, score) => assert.equal(estimateBand(score), band, `score ${score}`));
});
