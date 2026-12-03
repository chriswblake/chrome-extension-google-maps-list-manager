const { deepStrictEqual } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const script = readFileSync(`${__dirname}/../extension/list-view-defaults.js`, 'utf8');
const readListViewDefaults = runInNewContext(`${script}\nreadListViewDefaults;`);

test('preserves the saved search, grouping direction, and sort priority', () => {
  // Description: Read the values saved by the settings panel as the initial view.
  // Arrange
  const search = 'Beach';
  const group = [['labelValue', 'desc'], ['prefix', 'asc']];
  const sort = [['label', 'asc'], ['title', 'desc']];
  const settings = { 'list-view-default:search': search, 'list-view-default:group': group, 'list-view-default:sort': sort };

  // Act
  const defaults = readListViewDefaults(settings);

  // Assert
  deepStrictEqual(structuredClone(defaults), { search, group, sort });
});

test('falls back for absent or invalid defaults without dropping a valid setting', () => {
  // Description: Missing or malformed saved settings must not break the Lists toolbar.
  // Arrange
  const settings = { 'list-view-default:search': 'Beach', 'list-view-default:sort': [['title', 'invalid']] };
  const expected = { search: 'Beach', group: [], sort: [] };

  // Act
  const defaults = readListViewDefaults(settings);

  // Assert
  deepStrictEqual(structuredClone(defaults), expected);
});

test('restores a saved single grouping rule in the new list format', () => {
  // Description: Previously saved Defaults must still select the same grouping field and direction.
  // Arrange
  const settings = { 'list-view-default:group': ['label', 'desc'] };
  const expected = [['label', 'desc']];

  // Act
  const defaults = readListViewDefaults(settings);

  // Assert
  deepStrictEqual(structuredClone(defaults.group), expected);
});

test('keeps the first rule for each saved sort field', () => {
  // Description: A second rule for the same field cannot break ties, even in the opposite direction.
  // Arrange
  const sort = [['label', 'desc'], ['title', 'asc'], ['label', 'asc']];
  const settings = { 'list-view-default:sort': sort };
  const expected = [['label', 'desc'], ['title', 'asc']];

  // Act
  const defaults = readListViewDefaults(settings);

  // Assert
  deepStrictEqual(structuredClone(defaults.sort), expected);
});

test('drops retired title-prefix rules without dropping other saved rules', () => {
  // Description: Existing configurations may still contain the retired sort field.
  // Arrange
  const settings = { 'list-view-default:sort': [['prefix', 'asc'], ['title', 'desc']] };
  const expected = [['title', 'desc']];

  // Act
  const defaults = readListViewDefaults(settings);

  // Assert
  deepStrictEqual(structuredClone(defaults.sort), expected);
});
