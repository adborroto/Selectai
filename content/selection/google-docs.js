/**
 * Google Docs strategy.
 *
 * Problems with GDocs:
 *  1. window.getSelection().toString() is always empty — GDocs manages
 *     selection internally, not through the DOM selection API.
 *  2. GDocs calls stopPropagation() on mouseup/copy events, so document-level
 *     listeners (like the generic clipboard strategy) never fire.
 *
 * Fix:
 *  - Confirm selection via .kix-selection-overlay elements (GDocs renders
 *    these coloured rectangles over selected text).
 *  - Register the copy interceptor on *window* in capture phase, which runs
 *    before any GDocs handler regardless of stopPropagation.
 *  - Call document.execCommand('copy') to trigger GDocs' own copy logic,
 *    which populates clipboardData before we prevent the actual write.
 */
SelectionDetector.register((() => {
  let _intercepting = false;
  let _captured = '';

  // window capture = earliest possible — runs before GDocs' own listeners
  window.addEventListener('copy', (e) => {
    if (!_intercepting) return;
    _captured = e.clipboardData?.getData('text/plain') || '';
    e.preventDefault(); // don't touch the real clipboard
  }, true);

  return {
    name: 'google-docs',
    priority: 50, // after standard (100), before generic clipboard (-1)
    match: (url) => url.includes('docs.google.com'),
    detect: () => {
      // .kix-selection-overlay divs appear whenever GDocs has a text selection
      if (!document.querySelector('.kix-selection-overlay')) return null;

      return new Promise((resolve) => {
        _intercepting = true;
        _captured = '';
        document.execCommand('copy');
        // setTimeout(0) lets any synchronous GDocs copy processing finish
        setTimeout(() => {
          _intercepting = false;
          resolve(_captured.trim() || null);
        }, 0);
      });
    },
  };
})());
