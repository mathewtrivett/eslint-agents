import micromatch from "micromatch";

export function matches(value, pattern) {
  return micromatch.isMatch(value, pattern);
}
