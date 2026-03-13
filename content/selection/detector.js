/**
 * SelectionDetector — strategy registry for getting selected text.
 *
 * Each strategy:
 *   {
 *     name: string,
 *     priority: number,       // higher = tried first (default 0)
 *     match?: (url) => bool,  // if present, only runs on matching URLs
 *     detect: () => string | null | Promise<string | null>
 *   }
 *
 * Usage:
 *   const text = await SelectionDetector.getSelection();
 *   SelectionDetector.register({ name: 'my-app', priority: 50, detect: () => ... });
 */
const SelectionDetector = (() => {
  const _strategies = [];

  function register(strategy) {
    _strategies.push(strategy);
  }

  async function getSelection() {
    const url = location.href;

    const candidates = _strategies
      .filter((s) => !s.match || s.match(url))
      .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

    for (const strategy of candidates) {
      try {
        const text = await strategy.detect();
        if (text && text.trim().length > 1) return text.trim();
      } catch (_) {
        // strategy failed — try next
      }
    }

    return '';
  }

  return { register, getSelection };
})();


