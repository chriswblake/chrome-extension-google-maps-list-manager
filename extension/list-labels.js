let labelsEnabled = false;
let labelStyles = compileLabelStyles();

async function watchListLabelSettings() {
  let rules;
  let separators;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || (!changes.showListLabels && !changes.labelStyleRules && !changes.labelPrefixSeparators)) return;
    if (changes.showListLabels) labelsEnabled = changes.showListLabels.newValue === true;
    if (changes.labelStyleRules) rules = changes.labelStyleRules.newValue;
    if (changes.labelPrefixSeparators) separators = changes.labelPrefixSeparators.newValue;
    if (changes.labelStyleRules || changes.labelPrefixSeparators) labelStyles = compileLabelStyles(rules, separators);
    scheduleCount();
  });
  try {
    const { showListLabels, labelStyleRules, labelPrefixSeparators } =
      await chrome.storage.local.get(['showListLabels', 'labelStyleRules', 'labelPrefixSeparators']);
    labelsEnabled = showListLabels === true;
    rules = labelStyleRules;
    separators = labelPrefixSeparators;
    labelStyles = compileLabelStyles(rules, separators);
    scheduleCount();
  } catch (error) {
    console.debug('Could not load list label settings.', error);
  }
}

function renderListTitle(source, clone, titleRange, styles, prefixRemovals, groupLabelValues) {
  const text = titleRange.toString();
  const labels = styles ? Array.from(text.matchAll(/\[([^[\]]+)\]/g)).filter(match => match[1].trim()) : [];
  const removals = [...prefixRemovals, ...labels.map(match => [match.index, match.index + match[0].length])]
    .filter(([start, end]) => start < end).sort(([left], [right]) => left - right);
  if (!removals.length) return;

  // Rewrite only cloned title text, even when Maps splits a prefix or label across elements.
  const nativeText = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
  const clonedText = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
  let offset = 0;
  let removalIndex = 0;
  let firstTitleNode;
  let lastTitleNode;
  let lastNativeTitleNode;
  for (let original = nativeText.nextNode(); original; original = nativeText.nextNode()) {
    const node = clonedText.nextNode();
    if (!titleRange.intersectsNode(original)) continue;
    const end = offset + node.length;
    let visible = '';
    let cursor = 0;
    while (removalIndex < removals.length && removals[removalIndex][0] < end) {
      const [start, stop] = removals[removalIndex];
      visible += node.data.slice(cursor, Math.max(0, start - offset));
      cursor = Math.min(end, stop) - offset;
      if (stop > end) break;
      removalIndex++;
    }
    if (cursor) node.data = visible + node.data.slice(cursor);
    offset = end;
    if (original.data.trim()) {
      firstTitleNode ??= node;
      lastTitleNode = node;
      lastNativeTitleNode = original;
    }
  }
  if (!labels.length || !lastTitleNode) return;

  // Lay out the title and labels together, leaving the subtitle and row actions in place.
  for (let native = lastNativeTitleNode; !native.parentNode.contains(titleRange.endContainer); native = native.parentNode) {
    lastTitleNode = lastTitleNode.parentNode;
  }
  const parent = lastTitleNode.parentNode;
  if (!parent.contains(firstTitleNode)) firstTitleNode = lastTitleNode;
  while (firstTitleNode.parentNode !== parent) firstTitleNode = firstTitleNode.parentNode;

  const title = document.createElement('span');
  let line;
  if (firstTitleNode === lastTitleNode && lastTitleNode.nodeType === Node.ELEMENT_NODE) {
    line = lastTitleNode;
    title.append(...line.childNodes);
  } else {
    const range = document.createRange();
    line = document.createElement('span');
    firstTitleNode.before(line);
    range.setStartBefore(firstTitleNode);
    range.setEndAfter(lastTitleNode);
    title.append(range.extractContents());
  }
  const labelGroup = document.createElement('span');
  labelGroup.className = 'gmlm-list-labels';
  labelGroup.append(...labels.map(match => makeListLabel(match[1].trim(), styles, groupLabelValues?.get(match.index))));
  line.classList.add('gmlm-list-title-line');
  line.append(title, labelGroup);
  return labelGroup;
}

function reserveLabelMenuSpace(rows) {
  const updates = [];
  for (const { labelGroup, menuControl } of rows) {
    if (!labelGroup || !menuControl) continue;
    const line = labelGroup.parentElement;
    const bounds = line.getBoundingClientRect();
    const menu = menuControl.getBoundingClientRect();
    const style = getComputedStyle(line);
    const rtl = style.direction === 'rtl';
    const edgeInset = parseFloat(style.paddingInlineEnd) + parseFloat(style.borderInlineEndWidth);
    const overlap = rtl ? menu.right - bounds.left : bounds.right - menu.left;
    // Maps can place the menu over the row instead of reserving space in its layout.
    const space = menu.width && menu.height ? Math.max(0, Math.ceil(overlap - edgeInset + 4)) : 0;
    const margin = space ? `${space}px` : '';
    if (labelGroup.style.marginInlineEnd !== margin) updates.push([labelGroup, margin]);
  }
  for (const [labelGroup, margin] of updates) labelGroup.style.marginInlineEnd = margin;
}
