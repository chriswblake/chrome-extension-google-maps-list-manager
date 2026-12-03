const { equal } = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const script = readFileSync(`${__dirname}/../extension/label-rules.js`, 'utf8');
const { compileLabelStyles, labelPreviewSample } = runInNewContext(
  `${script}\n({ compileLabelStyles, labelPreviewSample });`
);

test('label rules preserve legacy visibility and prefer the new setting', () => {
  // Description: Existing labels keep their visibility while new rules default to showing text.
  // Arrange
  const rules = [
    { pattern: 'legacy icon', hideText: true },
    { pattern: 'legacy text', hideText: false },
    { pattern: 'default' },
    { pattern: 'explicit text', showText: true, hideText: true },
    { pattern: 'explicit icon', showText: false, hideText: false }
  ];

  // Act
  const { rules: [legacyIcon, legacyText, defaultRule, explicitText, explicitIcon] } = compileLabelStyles(rules);

  // Assert
  equal(legacyIcon.showText, false);
  equal(legacyText.showText, true);
  equal(defaultRule.showText, true);
  equal(explicitText.showText, true);
  equal(explicitIcon.showText, false);
});

test('label rules preserve legacy prefix choices and pattern defaults', () => {
  // Description: Explicit settings take priority over older inferred prefix visibility.
  // Arrange
  const rules = [
    { pattern: 'city:*' },
    { pattern: 'food*' },
    { pattern: 'city:*', hidePrefix: false },
    { pattern: 'food*', hidePrefix: true },
    { pattern: 'city:*', showPrefix: true, hidePrefix: true },
    { pattern: 'food*', showPrefix: false, hidePrefix: false }
  ];

  // Act
  const { rules: [inferredHidden, inferredVisible, legacyVisible, legacyHidden, explicitVisible, explicitHidden] } =
    compileLabelStyles(rules);

  // Assert
  equal(inferredHidden.showPrefix, false);
  equal(inferredVisible.showPrefix, true);
  equal(legacyVisible.showPrefix, true);
  equal(legacyHidden.showPrefix, false);
  equal(explicitVisible.showPrefix, true);
  equal(explicitHidden.showPrefix, false);
});

test('label previews prefer matching prefixed samples regardless of visibility', () => {
  // Description: Both visibility settings preview the same source label.
  // Arrange
  const { rules: [visible, hidden, suffix, exact], separators } = compileLabelStyles([
    { pattern: 'usa*', showPrefix: true },
    { pattern: 'usa*', showPrefix: false },
    { pattern: '*okinawa' },
    { pattern: 'okinawa' }
  ]);
  const custom = compileLabelStyles([{ pattern: '*okinawa' }, { pattern: '*' }], '$&');
  const star = compileLabelStyles([{ pattern: 'usa*' }], '*');
  const overlapping = compileLabelStyles([{ pattern: '*okinawa' }], 'pre');

  // Act
  const visibleSample = labelPreviewSample(visible, separators);
  const hiddenSample = labelPreviewSample(hidden, separators);
  const suffixSample = labelPreviewSample(suffix, separators);
  const exactSample = labelPreviewSample(exact, separators);
  const customSample = labelPreviewSample(custom.rules[0], custom.separators);
  const anySample = labelPreviewSample(custom.rules[1], custom.separators);
  const starSample = labelPreviewSample(star.rules[0], star.separators);
  const overlappingSample = labelPreviewSample(overlapping.rules[0], overlapping.separators);

  // Assert
  equal(visibleSample, 'usa:example');
  equal(hiddenSample, visibleSample);
  equal(suffixSample, 'c:okinawa');
  equal(exactSample, 'okinawa');
  equal(customSample, 'prefix$&okinawa');
  equal(anySample, 'prefix$&example');
  equal(starSample, 'usa*example');
  equal(overlappingSample, 'samplepreokinawa');
});
