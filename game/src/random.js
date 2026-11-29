// A small seeded random number generator (xorshift32): the same seed deals the same night,
// which is what makes the screenshot scenes repeatable. The state is one 32-bit word; every
// call scrambles it with three xor-shifts and returns a number in [0, 1).
export function createRandom(seed) {
  let state = (seed | 0) || 0x9e3779b9;
  if (state === 0) state = 0x9e3779b9;
  return function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
