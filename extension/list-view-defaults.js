const listViewDefaultValues = { search: '', group: ['none', 'asc'], sort: [] };
const listViewDefaultKey = field => `list-view-default:${field}`;
const listViewDefaultKeys = Object.keys(listViewDefaultValues).map(listViewDefaultKey);

const isSortDirection = value => value === 'asc' || value === 'desc';
const listViewDefaultFields = {
  search: value => typeof value === 'string',
  group: value => Array.isArray(value) && value.length === 2 &&
    ['none', 'prefix', 'label'].includes(value[0]) && isSortDirection(value[1]),
  sort: value => Array.isArray(value) && value.every(rule =>
    Array.isArray(rule) && rule.length === 2 &&
    ['title', 'prefix', 'label'].includes(rule[0]) && isSortDirection(rule[1])
  )
};

function readListViewDefaults(settings) {
  return Object.fromEntries(Object.entries(listViewDefaultValues).map(([field, fallback]) => {
    const value = settings[listViewDefaultKey(field)];
    return [field, listViewDefaultFields[field](value) ? value : fallback];
  }));
}
