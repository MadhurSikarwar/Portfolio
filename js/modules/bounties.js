import { el } from '../utils/dom.js';

/**
 * Render one wanted poster per project, and call `onOpen(id)` when its button is used.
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

function posterFor(project) {
    return el('li', { class: 'bounty paper' }, [
        el('span', { class: 'nail', 'aria-hidden': 'true' }),
        el('h3', { class: 'bounty__title display' }, [project.title]),
        el('p', { class: 'bounty__for' }, [`Wanted for ${project.wantedFor}`]),
        el('p', { class: 'bounty__summary' }, [project.summary]),
        el('p', { class: 'bounty__tools' }, [project.tools.join(', ')]),
        el('button', { class: 'btn', type: 'button', 'data-project': project.id }, [
            'Read the full account',
            el('span', { class: 'visually-hidden' }, [` of ${project.title}`]),
        ]),
    ]);
}
