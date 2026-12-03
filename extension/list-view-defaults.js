const sortFields = { title: 'Title', recency: 'Recency', labelPrefix: 'Label Prefix', label: 'Label Value' };
const groupFields = { prefix: 'Title Prefix', label: 'Label Prefix', labelValue: 'Label Value' };
const listViewDefaultValues = { search: '', group: [], sort: [] };
const listViewDefaultKey = field => `list-view-default:${field}`;
const listViewDefaultKeys = Object.keys(listViewDefaultValues).map(listViewDefaultKey);

const isSortDirection = value => value === 'asc' || value === 'desc';
const isListRule = (rule, fields) => Array.isArray(rule) && rule.length === 2 &&
  typeof rule[0] === 'string' && Object.hasOwn(fields, rule[0]) && isSortDirection(rule[1]);

function uniqueListRules(rules, fields) {
  const seen = new Set();
  return Array.isArray(rules) ? rules.filter(rule => {
    if (!isListRule(rule, fields) || seen.has(rule[0])) return false;
    seen.add(rule[0]);
    return true;
  }) : [];
}

function readGroupRules(value) {
  return uniqueListRules(typeof value?.[0] === 'string' ? [value] : value, groupFields);
}

function readListRules(list) {
  return Array.from(list.children, row => Array.from(row.querySelectorAll('select'), select => select.value));
}

function updateRuleFieldOptions(list, addButton, fields) {
  const selects = Array.from(list.children, row => row.querySelector('select'));
  const used = new Set(selects.map(select => select.value));
  for (const select of selects) {
    for (const option of select.options) {
      option.disabled = option.value !== select.value && used.has(option.value);
    }
  }
  const available = Object.keys(fields).find(field => !used.has(field));
  addButton.disabled = available === undefined;
  return available;
}

const listViewDefaultFields = {
  search: value => typeof value === 'string',
  group: value => Array.isArray(value) && value.length === readGroupRules(value).length,
  sort: value => Array.isArray(value) && value.every(rule => isListRule(rule, sortFields))
};

function readListViewDefaults(settings) {
  return Object.fromEntries(Object.entries(listViewDefaultValues).map(([field, fallback]) => {
    const value = settings[listViewDefaultKey(field)];
    if (field === 'sort') return [field, uniqueListRules(value, sortFields)];
    if (field === 'group') return [field, readGroupRules(value)];
    return [field, listViewDefaultFields[field](value) ? value : fallback];
  }));
}
