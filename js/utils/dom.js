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
