const assert = require('node:assert/strict');
const { test } = require('node:test');
const { parseManifestVersion, checkReleases } = require('../tools/extension-version.cjs');

test('only accepts canonical Chrome manifest versions', () => {
  // Description: Check the component and string boundaries without normalizing the manifest.
  // Arrange
  const canonical = '0.1.0.65535';
  const leadingZero = '0.01';
  const allZero = '0.0.0.0';
  const overflow = '65536';
  const extraComponent = '1.0.0.0.0';
  const numeric = 1;

  // Act
  const valid = parseManifestVersion(canonical);
  const parseLeadingZero = () => parseManifestVersion(leadingZero);
  const parseAllZero = () => parseManifestVersion(allZero);
  const parseOverflow = () => parseManifestVersion(overflow);
  const parseExtraComponent = () => parseManifestVersion(extraComponent);
  const parseNumeric = () => parseManifestVersion(numeric);

  // Assert
  assert.equal(valid, canonical);
  assert.throws(parseLeadingZero, /Chrome version/);
  assert.throws(parseAllZero, /Chrome version/);
  assert.throws(parseOverflow, /Chrome version/);
  assert.throws(parseExtraComponent, /Chrome version/);
  assert.throws(parseNumeric, /Chrome version/);
});

test('orders stable releases numerically', () => {
  // Description: A newer release anywhere in the list blocks the manifest version.
  // Arrange
  const candidate = '1.10';
  const older = { tag_name: 'v1.9' };
  const newer = { tag_name: 'v1.11' };

  // Act
  const checkOlder = () => checkReleases(candidate, [older]);
  const checkAll = () => checkReleases(candidate, [older, newer]);

  // Assert
  assert.doesNotThrow(checkOlder);
  assert.throws(checkAll, /must be newer than release v1\.11/);
});

test('treats omitted components like trailing zeros', () => {
  // Description: A different spelling of the same stable version is not an increase.
  // Arrange
  const candidate = '1.2';
  const releases = [{ tag_name: 'v1.2.0.0' }];

  // Act
  const check = () => checkReleases(candidate, releases);

  // Assert
  assert.throws(check, /must be newer than release v1\.2\.0\.0/);
});

test('ignores nonstable releases for ordering, but rejects reuse of an exact release tag', () => {
  // Description: A prerelease does not set the release floor but its tag is still taken.
  // Arrange
  const candidate = '1.2';
  const ignored = [
    { tag_name: 'v9-PR12' },
    { tag_name: 'beta' },
    { tag_name: 'v10', draft: true },
    { tag_name: 'v11', prerelease: true }
  ];
  const duplicate = { tag_name: 'v1.2', prerelease: true };

  // Act
  const checkIgnored = () => checkReleases(candidate, ignored);
  const checkDuplicate = () => checkReleases(candidate, [...ignored, duplicate]);

  // Assert
  assert.doesNotThrow(checkIgnored);
  assert.throws(checkDuplicate, /Release tag v1\.2 already exists/);
});
