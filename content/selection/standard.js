/**
 * Standard strategy — window.getSelection()
 * Works on most websites. Runs first.
 */
SelectionDetector.register({
  name: 'standard',
  priority: 100,
  detect: () => window.getSelection()?.toString() || null,
});
