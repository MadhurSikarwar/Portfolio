/**
 * Fetch an image so it is ready before the page changes to show it. Resolves on
 * load, on error, or after `capMs`, so a slow network never stalls the visitor.
 *
 * @param {string} src
 * @param {number} capMs
 * @returns {Promise<void>}
 */
export function preloadImage(src, capMs) {
    return new Promise((resolve) => {
        const image = new Image();
        image.onload = image.onerror = () => resolve();
        window.setTimeout(resolve, capMs);
        image.src = src;
    });
}
