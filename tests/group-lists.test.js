const { deepStrictEqual } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const sortScript = readFileSync(`${__dirname}/../extension/sort-lists.js`, 'utf8');
const labelScript = readFileSync(`${__dirname}/../extension/label-rules.js`, 'utf8');
const groupScript = readFileSync(`${__dirname}/../extension/group-lists.js`, 'utf8');
const { titlePrefixGroup, labelPrefixGroups, labelValueGroups, groupRowPaths, groupListRows, parsePrefixSeparators } = runInNewContext(
  `${sortScript}\n${labelScript}\n${groupScript}\n({ titlePrefixGroup, labelPrefixGroups, labelValueGroups, groupRowPaths, groupListRows, parsePrefixSeparators });`
);

function displayWithoutRanges(title, ranges) {
  return ranges.slice().reverse().reduce((text, [start, end]) => text.slice(0, start) + text.slice(end), title);
}

test('prefix grouping uses the longest separator only at the first matching position', () => {
  // Description: A short separator cannot consume just the start of a longer separator.
  // Arrange
  const title = 'Trips:: Beach >>> Sunset';
  const separators = parsePrefixSeparators(': :: >>>');
  const expected = ['Trips', 'Beach >>> Sunset'];

  // Act
  const { prefix, removals } = titlePrefixGroup(title, separators);
  const displayed = displayWithoutRanges(title, removals);

  // Assert
  deepStrictEqual([prefix, displayed], expected);
});

test('label value grouping combines prefixed and plain labels with the same value', () => {
  // Description: Use configured separators and create one membership per distinct value.
  // Arrange
  const title = 'Lunch (food > noodles)[noodles](city > Kyoto)(   )';
  const separators = parsePrefixSeparators('>');
  const expected = ['noodles', 'Kyoto'];

  // Act
  const groups = labelValueGroups(title, separators);

  // Assert
  deepStrictEqual(Array.from(groups.keys()), expected);
});

test('prefix grouping leaves bracketed text and skips its separators', () => {
  // Description: A label before the real separator must survive prefix removal.
  // Arrange
  const title = 'Trips [city:Tokyo] / Beach Stops [food]';
  const separators = parsePrefixSeparators();
  const expected = ['Trips', '[city:Tokyo] Beach Stops [food]'];

  // Act
  const { prefix, removals } = titlePrefixGroup(title, separators);
  const displayed = displayWithoutRanges(title, removals);

  // Assert
  deepStrictEqual([prefix, displayed], expected);
});

test('title prefix grouping skips separators inside parenthesized labels', () => {
  // Description: A parenthesized label can precede the real title separator.
  // Arrange
  const title = 'Trips (city:Tokyo) / Beach Stops';
  const separators = parsePrefixSeparators();
  const expected = ['Trips', '(city:Tokyo) Beach Stops'];

  // Act
  const { prefix, removals } = titlePrefixGroup(title, separators);
  const displayed = displayWithoutRanges(title, removals);

  // Assert
  deepStrictEqual([prefix, displayed], expected);
});

test('label grouping creates one member per distinct prefix', () => {
  // Description: Two food labels share a group; an unprefixed label does not create one.
  // Arrange
  const title = 'Trips: Beach Stops [food/noodles][city:Tokyo][food:ramen][favorite]';
  const separators = parsePrefixSeparators();
  const expected = [
    ['food', 'Trips: Beach Stops [noodles][city:Tokyo][ramen][favorite]'],
    ['city', 'Trips: Beach Stops [food/noodles][Tokyo][food:ramen][favorite]']
  ];

  // Act
  const groups = labelPrefixGroups(title, separators);
  const displayed = Array.from(groups, ([group, { removals }]) => [group, displayWithoutRanges(title, removals)]);

  // Assert
  deepStrictEqual(displayed, expected);
});

test('prefix grouping ignores separators within balanced nested brackets', () => {
  // Description: A separator outside an inner label is still ignored inside its enclosing brackets.
  // Arrange
  const title = 'Beach Stops [area [Tokyo]: East]';
  const separators = parsePrefixSeparators();
  const expected = '';

  // Act
  const { prefix } = titlePrefixGroup(title, separators);

  // Assert
  deepStrictEqual(prefix, expected);
});

test('a separator without a title leaves the original row ungrouped', () => {
  // Description: Stripping an empty title suffix would leave an unlabeled row.
  // Arrange
  const title = 'Trips / ';
  const separators = parsePrefixSeparators();
  const expected = ['', 'Trips / '];

  // Act
  const { prefix, removals } = titlePrefixGroup(title, separators);
  const displayed = displayWithoutRanges(title, removals);

  // Assert
  deepStrictEqual([prefix, displayed], expected);
});

test('each grouping mode respects its configured separators', () => {
  // Description: The defaults need not be present, and punctuation is treated literally.
  // Arrange
  const title = 'Trips / Local | Beach [food/noodles][city > Tokyo]';
  const titleSeparators = parsePrefixSeparators('|');
  const labelSeparators = parsePrefixSeparators('>');

  // Act
  const { prefix, removals } = titlePrefixGroup(title, titleSeparators);
  const groups = labelPrefixGroups(title, labelSeparators);
  const displayed = displayWithoutRanges(title, removals);

  // Assert
  deepStrictEqual([prefix, displayed, ...groups.keys()], ['Trips / Local', 'Beach [food/noodles][city > Tokyo]', 'city']);
});

test('group order is independent of member sorting and ungrouped stays last', () => {
  // Description: Group direction and title sort direction are separate, even across native containers.
  // Arrange
  const rows = [
    { path: ['Trips'], title: 'Beach Walks' },
    { path: ['Local'], title: 'Beach Walks' },
    { path: [''], title: 'Unlabeled' },
    { path: ['Local'], title: 'Bakeries' },
    { path: ['Trips'], title: 'Art Stops' }
  ];
  const ascending = [['prefix', 'asc']];
  const descending = [['prefix', 'desc']];
  const sortRules = [['title', 'asc']];
  const summarize = groups => Array.from(groups, ({ name, rows: members }) => [name, Array.from(members, row => row.title)]);
  const trips = ['Trips', ['Art Stops', 'Beach Walks']];
  const local = ['Local', ['Bakeries', 'Beach Walks']];
  const ungrouped = ['', ['Unlabeled']];

  // Act
  const asc = groupListRows(rows, ascending, sortRules);
  const desc = groupListRows(rows, descending, sortRules);

  // Assert
  deepStrictEqual(summarize(asc), [local, trips, ungrouped]);
  deepStrictEqual(summarize(desc), [trips, local, ungrouped]);
});

test('nested label fields stay paired and parent counts do not duplicate lists', () => {
  // Description: A list may appear in several children without combining unrelated labels.
  // Arrange
  const title = 'Trips / Lunch [food/noodles](city/tokyo)[food/sushi][noodles]';
  const fields = ['label', 'prefix', 'labelValue'];
  const separators = parsePrefixSeparators();
  const rules = [['label', 'asc'], ['prefix', 'asc'], ['labelValue', 'desc']];
  const sortRules = [];
  const expected = [
    ['city', 1, 'Trips', ['tokyo']],
    ['food', 1, 'Trips', ['sushi', 'noodles']],
    ['', 1, 'Trips', ['noodles']]
  ];

  // Act
  const rows = Array.from(groupRowPaths(title, fields, separators, separators), ({ path }) => ({ path, title, source: title }));
  const groups = groupListRows(rows, rules, sortRules, separators);
  const summary = Array.from(groups, ({ name, count, children: [child] }) =>
    [name, count, child.name, Array.from(child.children, group => group.name)]);

  // Assert
  deepStrictEqual(summary, expected);
});
