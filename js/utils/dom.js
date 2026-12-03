/**
 * Create an element with attributes and children, without using innerHTML,
 * so data is always inserted as text.
 *
 * @param {string} tag
 * @param {Record<string, string>} [attrs]
 * @param {Array<Node|string|null|undefined>} [children]
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
        node.setAttribute(key, value);
    }
    for (const child of children) {
        if (child == null) continue;
        node.append(child);
    }
    return node;
}

/**
 * querySelector that fails loudly when the markup and the script drift apart.
 * @param {string} selector
 * @param {ParentNode} [root]
 * @returns {HTMLElement}
 */
export function $(selector, root = document) {
    const node = root.querySelector(selector);
    if (!node) throw new Error(`Missing element: ${selector}`);
    return node;
}

/**
 * A project photograph (assets/img/projects/, built by tools/project_shots.py):
 * WebP at two widths with a JPEG fallback, fetched only as it nears the screen.
 *
 * @param {{ name: string, alt: string }} shot
 * @param {string} sizes  The `sizes` attribute for the layout it sits in.
 */
export function picture(shot, sizes) {
    const base = `assets/img/projects/${shot.name}`;
    return el('picture', {}, [
        el('source', { type: 'image/webp', srcset: `${base}-640.webp 640w, ${base}-1280.webp 1280w`, sizes }),
        el('img', { src: `${base}-640.jpg`, width: '640', height: '400', alt: shot.alt, loading: 'lazy', decoding: 'async' }),
    ]);
}
