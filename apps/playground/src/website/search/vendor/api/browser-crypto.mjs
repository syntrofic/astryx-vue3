// Browser adaptation of the tiny createHash surface the vendored ranker uses.
// The value keys a memoized derived table only; it never affects result order.
export function createHash() {
  const state = {text: ''};
  return {
    update(value) { state.text += String(value); return this; },
    digest() {
      let a = 0x811c9dc5;
      let b = 0x01000193;
      for (let i = 0; i < state.text.length; i++) {
        a = Math.imul(a ^ state.text.charCodeAt(i), 16777619) >>> 0;
        b = Math.imul(b + state.text.charCodeAt(i), 2246822519) >>> 0;
      }
      return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0') + state.text.length.toString(16);
    },
  };
}
