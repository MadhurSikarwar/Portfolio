import { el, $ } from '../utils/dom.js';

const CLOSE_FALLBACK_MS = 700;

/**
 * Project detail dialog with a cinematic open and close: black letterbox bars
 * slide in from top and bottom (see css/sections/dossier.css). Returns `open(id)`.
 *
 * @param {HTMLDialogElement} dialog
 * @param {import('../data/projects.js').Project[]} projects
 * @returns {(id: string) => void}
 */
export function initDossier(dialog, projects) {
    const title = $('[data-dossier="title"]', dialog);
    const wantedFor = $('[data-dossier="for"]', dialog);
    const body = $('[data-dossier="body"]', dialog);
    const tools = $('[data-dossier="tools"]', dialog);
    const links = $('[data-dossier="links"]', dialog);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Play the closing animation before actually closing.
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

    $('[data-dossier="close"]', dialog).addEventListener('click', close);

    // Escape: route through the animated close instead of the instant default.
    dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        close();
    });

    // Clicking the dimmed backdrop (the dialog element itself) closes it.
    dialog.addEventListener('click', (event) => {
        if (event.target === dialog) close();
    });

    return function open(id) {
        const project = projects.find((p) => p.id === id);
        if (!project) return;

        title.textContent = project.title;
        wantedFor.textContent = `Wanted for ${project.wantedFor}`;
        body.replaceChildren(...project.body.map((text) => el('p', {}, [text])));
        tools.textContent = project.tools.join(', ');
        // replaceChildren would print a null as the text "null", so only pass real links.
        const buttons = [externalLink(project.repo, 'View the code', 'btn')];
        if (project.live) buttons.push(externalLink(project.live, 'Visit the live site', 'btn btn--red'));
        links.replaceChildren(...buttons);

        dialog.showModal();
    };
}

function externalLink(href, label, className) {
    return el('a', { class: className, href, target: '_blank', rel: 'noopener' }, [label]);
}
