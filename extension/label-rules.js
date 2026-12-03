const legacyLabelIcons = {
  food: ['restaurant', 'M4 3v6a3 3 0 0 0 2 2.8V21m0-18v6m4-6v6a3 3 0 0 1-2 2.8V21m10 0V3c-3 2-4 5-4 9h4'],
  noodles: ['ramen_dining', 'M3 11h18c0 3.8-2.2 6.4-5.5 7.6L15 21H9l-.5-2.4C5.2 17.4 3 14.8 3 11Zm3-3 13-5M9 10l12-4'],
  city: ['location_city', 'M3 21h18M5 21V8h7v13m0-9h7v9M7.5 11h2m-2 3h2m-2 3h2m5-2h2m-2 3h2']
};
const defaultLabelColor = '#dceef3';
const defaultPrefixSeparators = ': /';

function* readListLabels(title) {
  for (const { 0: wrapped, 1: bracketed, 2: parenthesized, index } of title.matchAll(/\[([^[\]]+)\]|\(([^()]+)\)/g)) {
    const text = bracketed ?? parenthesized;
    if (text.trim()) yield { wrapped, text, index };
  }
}

const isPrefixSeparator = value => /^[^\s[\]]{1,3}$/.test(value);

function parsePrefixSeparators(value) {
  const separators = (typeof value === 'string' && value.trim() || defaultPrefixSeparators).split(/\s+/);
  return separators.every(isPrefixSeparator) ? [...new Set(separators)] : null;
}

function readLabelStyleRules(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(rule => rule && typeof rule.pattern === 'string').map(rule => ({
    pattern: rule.pattern,
    color: /^#[0-9a-f]{6}$/i.test(rule.color) ? rule.color : defaultLabelColor,
    icon: typeof rule.icon === 'string' && /^[a-z0-9_]+$/.test(rule.icon) ? rule.icon : 'none',
    iconPath: typeof rule.iconPath === 'string' && /^M[MQCLHVSZmlhvcsqz0-9 .,-]+$/.test(rule.iconPath) ? rule.iconPath : '',
    emoji: typeof rule.emoji === 'string' && rule.emoji.length <= 32 ? rule.emoji.trim() : '',
    showText: typeof rule.showText === 'boolean' ? rule.showText : rule.hideText !== true,
    showPrefix: typeof rule.showPrefix === 'boolean' ? rule.showPrefix :
      (typeof rule.hidePrefix === 'boolean' ? !rule.hidePrefix : !/^[^:*]+:\*$/.test(rule.pattern.trim()))
  }));
}

function createLabelIcon(path, legacy = false) {
  if (!path) return null;
  const svgNS = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(svgNS, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('fill', legacy ? 'none' : 'currentColor');
  if (legacy) {
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '1.8');
    icon.setAttribute('stroke-linecap', 'round');
    icon.setAttribute('stroke-linejoin', 'round');
  }
  const line = document.createElementNS(svgNS, 'path');
  line.setAttribute('d', path);
  icon.append(line);
  return icon;
}

function createLabelEmoji(emoji) {
  const icon = document.createElement('span');
  icon.className = 'gmlm-emoji-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = emoji;
  return icon;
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

function compileLabelStyles(rules, separators) {
  const compiled = readLabelStyleRules(rules).flatMap(rule => {
    const pattern = rule.pattern.trim();
    if (!pattern) return [];
    return [{ ...rule, pattern, matches: compileLabelPattern(pattern) }];
  });
  return {
    rules: compiled,
    separators: parsePrefixSeparators(separators) ?? parsePrefixSeparators()
  };
}

function findPrefixSeparator(label, separators) {
  let first = label.length;
  let separatorLength = 0;
  for (const separator of separators) {
    const index = label.indexOf(separator);
    if (index >= 0 && (index < first || (index === first && separator.length > separatorLength))) {
      first = index;
      separatorLength = separator.length;
    }
  }
  return separatorLength ? [first, separatorLength] : null;
}

function withoutLabelPrefix(label, separators) {
  const separator = findPrefixSeparator(label, separators);
  return separator?.[0] > 0 ? label.slice(separator[0] + separator[1]).trim() || label : label;
}

function labelPreviewSample({ pattern, matches }, separators) {
  const examples = ['food', 'food/noodles', 'c:okinawa', 'city:tokyo'].filter(matches);
  const parts = pattern.split('*');
  const fallback = parts.join('example');
  const separator = separators[0];
  const [start, ...rest] = parts;
  const end = rest.join('example');
  const stems = start ? [start] : ['prefix', 'sample'];
  const generated = rest.length ? stems.map(stem => `${stem}${separator}${start ? `example${end}` : end || 'example'}`) : [];
  return [...examples, fallback, ...generated].find(sample => withoutLabelPrefix(sample, separators) !== sample) ??
    examples[0] ?? fallback;
}

function labelInk(color) {
  const [red, green, blue] = color.slice(1).match(/../g).map(hex => {
    const channel = parseInt(hex, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.179 ? '#000' : '#fff';
}

function makeListLabel(label, { rules, separators }, groupValue) {
  const normalized = label.toLowerCase();
  const rule = rules.find(({ matches }) => matches(normalized));
  const element = document.createElement('span');
  element.className = 'gmlm-list-label';
  const legacy = legacyLabelIcons[rule?.icon]?.[1];
  const icon = rule?.emoji ? createLabelEmoji(rule.emoji) : createLabelIcon(rule?.iconPath || legacy, !rule?.iconPath);
  if (rule) {
    element.style.setProperty('--gmlm-label-fill', rule.color);
    element.style.setProperty('--gmlm-label-ink', labelInk(rule.color));
  }
  if (icon) element.append(icon);
  if (rule?.showText === false && icon) {
    element.append(Object.assign(document.createElement('span'), {
      className: 'gmlm-label-screen-reader',
      textContent: label
    }));
    element.title = label;
  } else {
    element.append(groupValue ?? (rule?.showPrefix === false ? withoutLabelPrefix(label, separators) : label));
  }
  return element;
}
