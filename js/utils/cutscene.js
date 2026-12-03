// A little longer than the closing animation, in case its end event never fires.
const CLOSE_FALLBACK_MS = 360;

/**
 * Animated open and close for a themed dialog (motion in css/sections/dossier.css).
 * Escape and a click on the dimmed backdrop (the dialog element itself) close it
 * too. Opening again while it is still closing cancels the close, so quick repeat
 * actions are never lost. Focus returns to the opener (native <dialog> behaviour).
 *
 * @param {HTMLDialogElement} dialog
 * @returns {{ open: () => void, close: () => void }}
 */
export function initCutscene(dialog) {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let fallback = 0;

    const onEnd = (event) => {
        if (event.target === dialog) finish();
    };
    const settle = () => {
        clearTimeout(fallback);
        dialog.removeEventListener('animationend', onEnd);
        dialog.classList.remove('is-closing');
    };
    const finish = () => {
        settle();
        dialog.close();
    };

    const open = () => {
        if (dialog.classList.contains('is-closing')) settle();
        if (!dialog.open) dialog.showModal();
    };

    const close = () => {
        if (!dialog.open || dialog.classList.contains('is-closing')) return;
        if (reducedMotion.matches) return dialog.close();
        dialog.classList.add('is-closing');
        // Whichever comes first, the end of the dialog's own 'hold' animation
        // or the fallback timer, finishes the close exactly once.
        fallback = window.setTimeout(finish, CLOSE_FALLBACK_MS);
        dialog.addEventListener('animationend', onEnd);
    };

    // Escape: route through the animated close instead of the instant default.
    dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        close();
    });

    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) close();
    });

    return { open, close };
}
