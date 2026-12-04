export interface Version {
  major: number;
  minor: number;
  patch: number;
}

const VERSION_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)/;

export function parseVersion(text: string): Version | undefined {
  const match = VERSION_PATTERN.exec(text.trim());
  if (!match) {
    return undefined;
  }
  const [, major, minor, patch] = match.map(Number);
  return major === undefined || minor === undefined || patch === undefined
    ? undefined
    : { major, minor, patch };
}

export const isAtLeast = (version: Version, minimum: Version): boolean =>
  version.major !== minimum.major
    ? version.major > minimum.major
    : version.minor !== minimum.minor
      ? version.minor > minimum.minor
      : version.patch >= minimum.patch;

export const formatVersion = (version: Version): string =>
  `${version.major}.${version.minor}.${version.patch}`;
