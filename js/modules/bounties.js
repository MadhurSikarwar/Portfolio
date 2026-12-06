import { el, picture } from '../utils/dom.js';

/**
 * Render one poster per project: the photograph of the real software pinned to
 * it, a one-line summary, and the way in to the full account, the code and the
 * live demo. Buttons carry `data-project`; js/main.js opens the dossier.
 *
 * @param {HTMLElement} list
 * @param {import('../data/projects.js').Project[]} projects
 */
export function renderBounties(list, projects) {
    // The strongest work goes up first, on the larger posters.
    const ordered = [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)];
    list.replaceChildren(...ordered.map(posterFor));
}

function posterFor(project, index) {
    const shot = project.shots[0];
    const size = project.featured ? 'bounty--featured' : 'bounty--minor';
    return el('li', { class: `bounty paper ${size}`, 'data-tilt': '', style: `--i:${index}` }, [
        el('span', { class: 'nail', 'aria-hidden': 'true' }),
        // A pointer shortcut only: keyboard users have the button below.
        el('figure', { class: 'photo bounty__photo', 'data-project': project.id }, [
            picture(shot, '(max-width: 640px) 90vw, (max-width: 980px) 45vw, 340px'),
            el('figcaption', { class: 'photo__tag' }, [shot.tag]),
        ]),
        el('div', { class: 'bounty__text' }, [
            el('p', { class: 'bounty__kind' }, [project.kind]),
            el('h3', { class: 'bounty__title display' }, [project.title]),
            el('p', { class: 'bounty__summary' }, [project.summary]),
            el('p', { class: 'bounty__tools' }, [project.tools.slice(0, 5).join(' · ')]),
            el('div', { class: 'bounty__actions' }, [
                el('button', { class: 'btn btn--red', type: 'button', 'data-project': project.id }, [
                    el('span', { 'data-ghost': 'Open the tale' }, ['Full account']),
                    el('span', { class: 'visually-hidden' }, [` of ${project.title}`]),
                ]),
                el('span', { class: 'bounty__links' }, [
                    link(project.repo, 'Code', 'Read the code', `${project.title} on GitHub`),
                    project.live ? link(project.live, 'Live demo', 'Live demo', `for ${project.title}`) : null,
                ]),
            ]),
        ]),
    ]);
}

function link(href, words, islandWords, spoken) {
    return el('a', { class: 'bounty__link', href, target: '_blank', rel: 'noopener' }, [
        el('span', { 'data-ghost': islandWords }, [words]),
        el('span', { class: 'visually-hidden' }, [` ${spoken}`]),
    ]);
}
