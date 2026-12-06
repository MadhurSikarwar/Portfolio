import { el } from '../utils/dom.js';

/**
 * Newspaper front page: the newest update is the lead story, set beside a small
 * "situation wanted" advertisement; older ones run as columns beneath, then a
 * line each for other hackathon builds.
 *
 * @param {HTMLElement} container
 * @param {import('../data/dispatches.js').Dispatch[]} dispatches
 * @param {{ name: string, note: string, link: string }[]} sideTrails
 */
export function renderGazette(container, dispatches, sideTrails) {
    const [lead, ...rest] = dispatches;
    const parts = [el('div', { class: 'gazette__front' }, [story(lead, 'gazette__lead'), advert()])];
    // The columns (and the rule above them) only print when there are more stories.
    if (rest.length) parts.push(el('div', { class: 'gazette__columns' }, rest.map((d) => story(d, 'gazette__story'))));
    if (sideTrails.length) parts.push(notices(sideTrails));
    container.replaceChildren(...parts);
}

function story(dispatch, className) {
    return el('article', { class: className }, [
        el('p', { class: 'gazette__dateline' }, [`${dispatch.date} · ${dispatch.subject}`]),
        el('h3', { class: 'gazette__headline display' }, [dispatch.headline]),
        el('p', { class: 'gazette__body' }, [dispatch.body]),
        el('a', { class: 'gazette__link', href: dispatch.link, target: '_blank', rel: 'noopener' }, [
            el('span', { 'data-ghost': 'Read the record on GitHub' }, ['See the commit on GitHub']),
            el('span', { class: 'visually-hidden' }, [` for ${dispatch.headline}`]),
        ]),
    ]);
}

function notices(sideTrails) {
    return el('div', { class: 'gazette__notices' }, [
        el('h3', { class: 'gazette__notices-title', 'data-ghost': 'Other roads travelled' }, ['Other expeditions']),
        el(
            'ul',
            {},
            sideTrails.map((trail) =>
                el('li', {}, [
                    el('a', { href: trail.link, target: '_blank', rel: 'noopener' }, [trail.name]),
                    ` — ${trail.note}`,
                ]),
            ),
        ),
    ]);
}

/** Old-newspaper classified ad, pointing readers to the contact section. */
function advert() {
    return el('aside', { class: 'gazette__ad', 'aria-label': 'Advertisement' }, [
        el('p', { class: 'gazette__ad-kicker', 'data-ghost': 'A blade for hire' }, ['Situation wanted']),
        el('p', { class: 'gazette__ad-title display', 'data-ghost': 'Able hand seeks a lord to serve' }, ['Able hand seeks internship']),
        el('p', { class: 'gazette__ad-body' }, ['Builds firmware, servers and front ends, and finishes what gets started.']),
        el('a', { class: 'gazette__ad-link', href: '#telegraph', 'data-ghost': 'Send word to the Ghost' }, ['Enquire at the Telegraph Office']),
    ]);
}
