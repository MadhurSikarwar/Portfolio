import { el } from '../utils/dom.js';

/**
 * Hackathon front page: the first dispatch is the lead story, the rest run
 * as columns beneath it. Result and date print only when they are filled in.
 *
 * @param {HTMLElement} container
 * @param {import('../data/dispatches.js').Dispatch[]} dispatches
 */
export function renderGazette(container, dispatches) {
    const [lead, ...rest] = dispatches;
    container.replaceChildren(
        story(lead, 'gazette__lead'),
        el('div', { class: 'gazette__columns' }, rest.map((d) => story(d, 'gazette__story'))),
    );
}

function story(dispatch, className) {
    const dateline = [dispatch.event, dispatch.date, dispatch.result].filter(Boolean).join(', ');
    return el('article', { class: className }, [
        el('p', { class: 'gazette__dateline' }, [dateline]),
        el('h3', { class: 'gazette__headline display' }, [dispatch.headline]),
        el('p', { class: 'gazette__body' }, [dispatch.body]),
        el('a', { class: 'gazette__link', href: dispatch.repo, target: '_blank', rel: 'noopener' }, [
            'Read the full account on GitHub',
        ]),
    ]);
}
