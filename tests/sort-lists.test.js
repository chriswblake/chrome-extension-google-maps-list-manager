const { deepStrictEqual } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const sortScript = readFileSync(`${__dirname}/../extension/sort-lists.js`, 'utf8');
const labelScript = readFileSync(`${__dirname}/../extension/label-rules.js`, 'utf8');
const { sortListRows, sortOverlayRows, parsePrefixSeparators } = runInNewContext(
  `${labelScript}\n${sortScript}\n({ sortListRows, sortOverlayRows, parsePrefixSeparators });`
);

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

test('label value ignores the optional prefix and uses the first label', () => {
  // Description: Configured separators split a label even when list label styling is off.
  // Arrange
  const apple = { title: 'Zoo () (z > Apple)[Aardvark]' };
  const berries = { title: 'Park [Berries]' };
  const cherry = { title: 'Arena [a > Cherry]' };
  const none = { title: 'No label' };
  const rows = [none, cherry, berries, apple];
  const rules = [['label', 'asc']];
  const separators = parsePrefixSeparators('>');

  // Act
  const sorted = sortListRows(rows, rules, separators);

  // Assert
  deepStrictEqual(Array.from(sorted), [apple, berries, cherry, none]);
});

test('label prefix sorts by the first label and leaves unprefixed labels last', () => {
  // Description: A later prefixed label does not supply a prefix for the first label.
  // Arrange
  const food = { title: 'Zoo [food > Apple]' };
  const day = { title: 'Arena (day > Cherry)' };
  const none = { title: 'Park [Berries][abc > Fruit]' };
  const rows = [food, none, day];
  const rules = [['labelPrefix', 'asc']];
  const separators = parsePrefixSeparators('>');

  // Act
  const sorted = sortListRows(rows, rules, separators);

  // Assert
  deepStrictEqual(Array.from(sorted), [day, food, none]);
});
