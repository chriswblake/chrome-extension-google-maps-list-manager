const sortFields = { title: 'Title', recency: 'Recency', labelPrefix: 'Label Prefix', label: 'Label Value' };
const groupFields = { none: 'None', prefix: 'Title Prefix', label: 'Label Prefix', labelValue: 'Label Value' };
const listViewDefaultValues = { search: '', group: ['none', 'asc'], sort: [] };
const listViewDefaultKey = field => `list-view-default:${field}`;
const listViewDefaultKeys = Object.keys(listViewDefaultValues).map(listViewDefaultKey);

const isSortDirection = value => value === 'asc' || value === 'desc';
const isSortRule = rule => Array.isArray(rule) && rule.length === 2 &&
  typeof rule[0] === 'string' && Object.hasOwn(sortFields, rule[0]) && isSortDirection(rule[1]);

function uniqueSortRules(rules) {
  const seen = new Set();
  return Array.isArray(rules) ? rules.filter(rule => {
    if (!isSortRule(rule) || seen.has(rule[0])) return false;
    seen.add(rule[0]);
    return true;
  }) : [];
}

function updateSortFieldOptions(list, addButton) {
  const selects = Array.from(list.children, row => row.querySelector('select'));
  const used = new Set(selects.map(select => select.value));
  for (const select of selects) {
    for (const option of select.options) {
      option.disabled = option.value !== select.value && used.has(option.value);
    }
  }
  const available = Object.keys(sortFields).find(field => !used.has(field));
  addButton.disabled = available === undefined;
  return available;
}

const listViewDefaultFields = {
  search: value => typeof value === 'string',
  group: value => Array.isArray(value) && value.length === 2 &&
    typeof value[0] === 'string' && Object.hasOwn(groupFields, value[0]) && isSortDirection(value[1]),
  sort: value => Array.isArray(value) && value.every(isSortRule)
};

function readListViewDefaults(settings) {
  return Object.fromEntries(Object.entries(listViewDefaultValues).map(([field, fallback]) => {
    const value = settings[listViewDefaultKey(field)];
    if (field === 'sort') return [field, uniqueSortRules(value)];
    return [field, listViewDefaultFields[field](value) ? value : fallback];
  }));
}
