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
  const group = ['label', 'desc'];
  const sort = [['prefix', 'asc'], ['title', 'desc']];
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
  const expected = { search: 'Beach', group: ['none', 'asc'], sort: [] };

  // Act
  const defaults = readListViewDefaults(settings);

  // Assert
  deepStrictEqual(structuredClone(defaults), expected);
});
