import { initCutscene } from '../utils/cutscene.js';

/**
 * Résumé preview: any `[data-papers="open"]` control opens the page in a themed
 * dialog; `[data-papers="close"]`, Escape or the backdrop close it.
 * The full-size page image is lazy, so it only downloads when first opened.
 *
 * @param {HTMLDialogElement} dialog
 */
export function initPapers(dialog) {
    const cutscene = initCutscene(dialog);
    dialog.querySelector('[data-papers="close"]').addEventListener('click', cutscene.close);

    document.addEventListener('click', (event) => {
        const opener = event.target.closest('[data-papers="open"]');
        if (!opener || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault(); // links to #papers still work without this script
        cutscene.open();
    });
}
