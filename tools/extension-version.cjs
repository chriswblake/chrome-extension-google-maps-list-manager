// Validate Chrome's numeric manifest version.
function parseManifestVersion(version) {
  const chromeVersion = /^(0|[1-9][0-9]{0,4})(\.(0|[1-9][0-9]{0,4})){0,3}$/;
  if (typeof version === 'string' && chromeVersion.test(version)) {
    const parts = version.split('.').map(Number);
    if (parts.some(part => part > 0) && parts.every(part => part <= 65535)) return version;
  }
  throw new Error('Manifest version must be a nonzero Chrome version (1–4 canonical components, each 0–65535)');
}

// Reject reused tags and compare against stable releases.
function checkReleases(version, releases) {
  const candidate = parseManifestVersion(version).split('.').map(BigInt);
  for (const { tag_name: tag, draft, prerelease } of releases) {
    if (tag === `v${version}`) throw new Error(`Release tag ${tag} already exists`);
    if (draft || prerelease || !/^v[0-9]+(\.[0-9]+)*$/.test(tag)) continue;

    // Omitted components compare as zero, so 1.2 and 1.2.0 are equivalent.
    const released = tag.slice(1).split('.').map(BigInt);
    const components = Math.max(candidate.length, released.length);
    let order = 0n;
    for (let i = 0; i < components && order === 0n; i++) {
      order = (candidate[i] ?? 0n) - (released[i] ?? 0n);
    }
    if (order <= 0n) throw new Error(`Manifest version ${version} must be newer than release ${tag}`);
  }
}

module.exports = { parseManifestVersion, checkReleases };
