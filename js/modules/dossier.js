import { el, $ } from '../utils/dom.js';
import { copyText } from '../utils/clipboard.js';

const CLOSE_FALLBACK_MS = 700;
const COPIED_MS = 2200;

/** Each open dossier has its own address, e.g. /#wanted/resqmesh, so it can be shared. */
const HASH_PREFIX = '#wanted/';

/**
 * Project detail dialog with a cinematic open and close: black letterbox bars
 * slide in from top and bottom (see css/sections/dossier.css). Returns `open(id)`.
 *
 * Opening a dossier puts `#wanted/<id>` in the address bar (replaceState, so the
 * Back button is not filled with dossiers); loading that address opens it again.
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

    // The address to put back when the dossier closes.
    let returnHash = '';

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

    // However it closed, take the dossier's address back out of the URL.
    dialog.addEventListener('close', () => {
        if (location.hash.startsWith(HASH_PREFIX)) {
            history.replaceState(null, '', returnHash || location.pathname + location.search);
        }
    });

    // "Copy link": the banner can't show over a modal dialog, so the button itself confirms.
    links.addEventListener('click', async (event) => {
        const button = event.target.closest('[data-dossier="copy"]');
        if (!button) return;
        const ok = await copyText(location.href);
        button.textContent = ok ? 'Link copied' : 'Copy failed';
        window.setTimeout(() => (button.textContent = 'Copy link'), COPIED_MS);
    });

    function open(id) {
        const project = projects.find((p) => p.id === id);
        if (!project) return;

        title.textContent = project.title;
        wantedFor.textContent = `Wanted for ${project.wantedFor}`;
        body.replaceChildren(...project.body.map((text) => el('p', {}, [text])));
        tools.textContent = project.tools.join(', ');
        // replaceChildren would print a null as the text "null", so only pass real links.
        const buttons = [externalLink(project.repo, 'View the code', 'btn')];
        if (project.live) buttons.push(externalLink(project.live, 'Visit the live site', 'btn btn--red'));
        buttons.push(el('button', { class: 'btn', type: 'button', 'data-dossier': 'copy' }, ['Copy link']));
        links.replaceChildren(...buttons);

        if (!location.hash.startsWith(HASH_PREFIX)) returnHash = location.hash;
        history.replaceState(null, '', HASH_PREFIX + project.id);
        if (!dialog.open) dialog.showModal();
    }

    // Arriving on a shared link: put the bounty board behind the dossier, then open it.
    const openFromHash = () => {
        if (!location.hash.startsWith(HASH_PREFIX)) return;
        const id = decodeURIComponent(location.hash.slice(HASH_PREFIX.length));
        if (!projects.some((p) => p.id === id)) return;
        returnHash = '#bounties';
        document.getElementById('bounties')?.scrollIntoView({ behavior: 'instant' });
        open(id);
    };
    window.addEventListener('hashchange', openFromHash);
    openFromHash();

    return open;
}

function externalLink(href, label, className) {
    return el('a', { class: className, href, target: '_blank', rel: 'noopener' }, [label]);
}
