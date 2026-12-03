const CLOSE_FALLBACK_MS = 700;

/**
 * Cinematic close for a letterboxed dialog (styles in css/sections/dossier.css):
 * plays the closing animation, then closes. Escape and a click on the dimmed
 * backdrop (the dialog element itself) go through it too. Returns `close()`.
 *
 * @param {HTMLDialogElement} dialog
 * @returns {() => void}
 */
export function initCutscene(dialog) {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const close = () => {
        if (!dialog.open || dialog.classList.contains('is-closing')) return;
        if (reducedMotion) return dialog.close();
        dialog.classList.add('is-closing');

        // Whichever comes first, the end of the dialog's own 'hold' animation
        // or the fallback timer, finishes the close exactly once.
        let fallback = 0;
        const onEnd = (event) => {
            if (event.target === dialog) finish();
        };
        const finish = () => {
            clearTimeout(fallback);
            dialog.removeEventListener('animationend', onEnd);
            dialog.classList.remove('is-closing');
            dialog.close();
        };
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

    return close;
}
