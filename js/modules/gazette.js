import { el } from '../utils/dom.js';

/**
 * Hackathon front page: the first dispatch is the lead story, set beside a
 * small "situation wanted" advertisement; the rest run as columns beneath.
 * Result and date print only when they are filled in.
 *
 * @param {HTMLElement} container
 * @param {import('../data/dispatches.js').Dispatch[]} dispatches
 */
export function renderGazette(container, dispatches) {
    const [lead, ...rest] = dispatches;
    container.replaceChildren(
        el('div', { class: 'gazette__front' }, [story(lead, 'gazette__lead'), advert()]),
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

/** Old-newspaper classified ad, pointing readers to the contact section. */
function advert() {
    return el('aside', { class: 'gazette__ad', 'aria-label': 'Advertisement' }, [
        el('p', { class: 'gazette__ad-kicker' }, ['Situation wanted']),
        el('p', { class: 'gazette__ad-title display' }, ['Able hand seeks internship']),
        el('p', { class: 'gazette__ad-body' }, [
            'Writes C, C++, Python and TypeScript. Builds firmware, servers and front ends, and finishes what gets started.',
        ]),
        el('a', { class: 'gazette__ad-link', href: '#telegraph' }, ['Enquire at the Telegraph Office']),
    ]);
}
