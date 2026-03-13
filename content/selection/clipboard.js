/**
 * Clipboard-intercept strategy — fallback for apps that manage their own
 * selection (Google Docs, Notion canvas, CodeMirror, etc.).
 *
 * Triggers document.execCommand('copy'), intercepts the copy event before
 * it reaches the clipboard, and returns the text. The user's actual clipboard
 * is never modified (e.preventDefault() suppresses the write).
 *
 * Runs last (priority -1) so the standard strategy is always tried first.
 * Can be narrowed to specific URLs by adding a `match` filter if needed.
 */
SelectionDetector.register((() => {
  let _intercepting = false;
  let _captured = '';

  // Capture phase so we run before any app-level handlers
  document.addEventListener(
    'copy',
    (e) => {
      if (!_intercepting) return;
      _captured = e.clipboardData?.getData('text/plain') || '';
      e.preventDefault(); // do NOT write to the real clipboard
    },
    true
  );

  return {
    name: 'clipboard-intercept',
    priority: -1,
    detect: () => {
      _intercepting = true;
      _captured = '';
      document.execCommand('copy');
      _intercepting = false;
      return _captured || null;
    },
  };
})());
