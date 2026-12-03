import { el } from '../utils/dom.js';

/**
 * Render one wanted poster per project, and call `onOpen(id)` when its button is used.
 * Projects with a deployed site get a red "Live" ink stamp that links straight to it.
 *
 * @param {HTMLElement} list
 * @param {import('../data/projects.js').Project[]} projects
 * @param {(id: string) => void} onOpen
 */
export function renderBounties(list, projects, onOpen) {
    list.replaceChildren(...projects.map(posterFor));

    list.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-project]');
        if (button) onOpen(button.dataset.project);
    });
}

function posterFor(project, index) {
    return el('li', { class: 'bounty paper', 'data-tilt': '', style: `--i:${index}` }, [
        el('span', { class: 'nail', 'aria-hidden': 'true' }),
        project.live
            ? el('a', { class: 'bounty__live', href: project.live, target: '_blank', rel: 'noopener' }, [
                  'Live',
                  el('span', { class: 'visually-hidden' }, [` site of ${project.title}`]),
              ])
            : null,
        el('h3', { class: 'bounty__title display' }, [project.title]),
        el('p', { class: 'bounty__for' }, [el('span', { 'data-got': 'Sought for' }, ['Wanted for']), ` ${project.wantedFor}`]),
        el('p', { class: 'bounty__summary' }, [project.summary]),
        el('p', { class: 'bounty__tools' }, [project.tools.join(', ')]),
        el('button', { class: 'btn', type: 'button', 'data-project': project.id, 'data-got': 'Read the full tale' }, [
            'Read the full account',
            el('span', { class: 'visually-hidden' }, [` of ${project.title}`]),
        ]),
    ]);
}
