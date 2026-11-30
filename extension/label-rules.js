const defaultLabelColor = '#dceef3';

function readLabelStyleRules(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(rule => rule && typeof rule.pattern === 'string').map(rule => ({
    pattern: rule.pattern,
    color: /^#[0-9a-f]{6}$/i.test(rule.color) ? rule.color : defaultLabelColor
  }));
}

function compileLabelPattern(pattern) {
  const [first, ...middle] = pattern.toLowerCase().split('*');
  if (!middle.length) return label => label === first;
  const last = middle.pop();
  return label => {
    if (!label.startsWith(first) || !label.endsWith(last)) return false;
    let start = first.length;
    const end = label.length - last.length;
    for (const part of middle) {
      const index = label.indexOf(part, start);
      if (index < 0 || index + part.length > end) return false;
      start = index + part.length;
    }
    return start <= end;
  };
}

function compileLabelStyles(rules) {
  return readLabelStyleRules(rules).flatMap(rule => {
    const pattern = rule.pattern.trim();
    if (!pattern) return [];
    const prefix = /^([^:*]+:)\*$/.exec(pattern)?.[1];
    return [{ ...rule, pattern, matches: compileLabelPattern(pattern), prefix }];
  });
}

function labelInk(color) {
  const [red, green, blue] = color.slice(1).match(/../g).map(hex => {
    const channel = parseInt(hex, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.179 ? '#000' : '#fff';
}

function makeLabelChip(label, styles) {
  const normalized = label.toLowerCase();
  const rule = styles.find(({ matches }) => matches(normalized));
  const chip = document.createElement('span');
  chip.className = 'gmlm-label-chip';
  if (rule) {
    chip.style.setProperty('--gmlm-label-fill', rule.color);
    chip.style.setProperty('--gmlm-label-ink', labelInk(rule.color));
  }
  chip.append(rule?.prefix ? label.slice(rule.prefix.length) || label : label);
  return chip;
}
