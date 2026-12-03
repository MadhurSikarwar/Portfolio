import { el, $, picture } from '../utils/dom.js';
import { copyText } from '../utils/clipboard.js';
import { initCutscene } from '../utils/cutscene.js';
import { t } from './theme.js';

const COPIED_MS = 2200;

/** Each open dossier has its own address, e.g. /#wanted/resqmesh, so it can be shared. */
const HASH_PREFIX = '#wanted/';

/**
 * Project detail dialog: the problem, what was built, my part in it, a hard
 * choice, where it stands and the evidence. Its entrance differs by theme (see
 * css/sections/dossier.css). Returns `open(id)`.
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
    const kind = $('[data-dossier="kind"]', dialog);
    const body = $('[data-dossier="body"]', dialog);
    const links = $('[data-dossier="links"]', dialog);
    const scroller = $('.dossier__inner', dialog);

    // The address to put back when the dossier closes.
    let returnHash = '';

    // Animated close; also handles Escape and clicks on the backdrop.
    const cutscene = initCutscene(dialog);
    $('[data-dossier="close"]', dialog).addEventListener('click', cutscene.close);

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
        kind.textContent = project.kind;
        wantedFor.textContent = `${t('Wanted for', 'Sought for')} ${project.wantedFor}`;

        // replaceChildren would print a null as the text "null", so only pass real links.
        const buttons = [externalLink(project.repo, t('View the code', 'Inspect the code'), 'btn btn--red')];
        if (project.live) buttons.push(externalLink(project.live, t('Visit the live demo', 'Ride to the live demo'), 'btn'));
        buttons.push(el('button', { class: 'btn', type: 'button', 'data-dossier': 'copy' }, ['Copy link']));
        links.replaceChildren(...buttons);

        body.replaceChildren(...account(project));

        if (!location.hash.startsWith(HASH_PREFIX)) returnHash = location.hash;
        history.replaceState(null, '', HASH_PREFIX + project.id);
        cutscene.open();
        scroller.scrollTop = 0;
    }

    // Arriving on a shared link: put the bounty board behind the dossier, then open it.
    const openFromHash = () => {
        if (!location.hash.startsWith(HASH_PREFIX)) return;
        const id = location.hash.slice(HASH_PREFIX.length);
        if (!projects.some((p) => p.id === id)) return;
        returnHash = '#bounties';
        document.getElementById('bounties')?.scrollIntoView({ behavior: 'instant' });
        open(id);
    };
    window.addEventListener('hashchange', openFromHash);
    openFromHash();

    return open;
}

/** The sections of a project's account, in reading order. */
function account(project) {
    const [lead, ...more] = project.shots;
    return [
        figure(lead),
        part(t('The problem', 'The need'), para(project.problem)),
        part(t('What it does', 'What was forged'), para(project.does)),
        part('My part', para(project.role)),
        part(t('A hard choice', 'The hard choice'), para(project.challenge)),
        part(t('Where it stands', 'Where it stands'), para(project.status), el('p', { class: 'dossier__sub' }, ['Known limits']), list(project.limits)),
        part(t('Evidence', 'Proof'), list(project.proof), ...more.map(figure)),
        part(t('Tools used', 'Arms borne'), para(project.tools.join(', '))),
    ];
}

function part(heading, ...children) {
    return el('section', { class: 'dossier__part' }, [el('h3', { class: 'dossier__heading' }, [heading]), ...children]);
}

const para = (text) => el('p', {}, [text]);
const list = (items) => el('ul', {}, items.map((text) => el('li', {}, [text])));

function figure(shot) {
    return el('figure', { class: 'photo dossier__figure' }, [
        picture(shot, '(max-width: 900px) 90vw, 760px'),
        el('figcaption', {}, [shot.caption]),
    ]);
}

function externalLink(href, label, className) {
    return el('a', { class: className, href, target: '_blank', rel: 'noopener' }, [label]);
}
