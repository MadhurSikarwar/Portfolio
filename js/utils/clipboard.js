/**
 * Copy text to the clipboard. Resolves false instead of throwing when the
 * browser refuses (insecure origin, permission denied), so callers can say so.
 *
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
}
