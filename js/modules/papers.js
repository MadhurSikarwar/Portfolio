import { initCutscene } from '../utils/cutscene.js';

/**
 * Résumé preview: any `[data-papers="open"]` control opens the page in the
 * letterboxed dialog; `[data-papers="close"]`, Escape or the backdrop close it.
 * The full-size page image is lazy, so it only downloads when first opened.
 *
 * @param {HTMLDialogElement} dialog
 */
export function initPapers(dialog) {
    const close = initCutscene(dialog);
    dialog.querySelector('[data-papers="close"]').addEventListener('click', close);

    document.addEventListener('click', (event) => {
        if (!event.target.closest('[data-papers="open"]')) return;
        if (!dialog.open) dialog.showModal();
    });
}
