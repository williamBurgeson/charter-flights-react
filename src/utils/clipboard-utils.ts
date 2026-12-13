/**
 * Copy text to the clipboard.
 * Returns true if it was copied, false if not (clipboard unavailable, e.g. an
 * insecure page or old browser, or permission refused), so the caller can show
 * a suitable message. Must be called from a user action such as a click.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!navigator.clipboard) {
    return false
  }

  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (e) {
    console.warn('copyTextToClipboard: could not copy', e)
    return false
  }
}
