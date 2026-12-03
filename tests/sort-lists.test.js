const { deepStrictEqual } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const sortScript = readFileSync(`${__dirname}/../extension/sort-lists.js`, 'utf8');
const { sortListRows, sortOverlayRows } = runInNewContext(`${sortScript}\n({ sortListRows, sortOverlayRows });`);

test('recency follows the original list order across native containers', () => {
  // Description: Desc keeps Maps order; Asc reverses it instead of sorting by title.
  // Arrange
  const first = { title: 'Zoo', group: 'first' };
  const second = { title: 'Park', group: 'second' };
  const third = { title: 'Aquarium', group: 'second' };
  const rows = [first, second, third];
  const descending = [['recency', 'desc']];
  const ascending = [['recency', 'asc']];

  // Act
  const desc = sortOverlayRows(rows, descending);
  const asc = sortOverlayRows(rows, ascending);

  // Assert
  deepStrictEqual(Array.from(desc), rows);
  deepStrictEqual(Array.from(asc), [third, second, first]);
});

test('recency breaks title ties without overriding the preceding rule', () => {
  // Description: Within a list group, recency only breaks ties left by earlier rules.
  // Arrange
  const first = { title: 'Park' };
  const second = { title: 'Arena' };
  const third = { title: 'Park' };
  const rows = [first, second, third];
  const rules = [['title', 'asc'], ['recency', 'asc']];

  // Act
  const sorted = sortListRows(rows, rules);

  // Assert
  deepStrictEqual(Array.from(sorted), [second, third, first]);
});
