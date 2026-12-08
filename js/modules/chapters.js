import { initCutscene } from '../utils/cutscene.js';
import { currentTime } from './time-of-day.js';
import { t } from './theme.js';

/** Fired on document when the chapter select opens (js/modules/foley.js answers it). */
export const CHAPTERS_EVENT = 'chaptersopen';

/*
 * The chapter select (markup in index.html, style in css/components/chapters.css):
 * every section, like a game's pause menu. The panel slides in over the page; the
 * chapter under the pointer (or the keyboard) shows its own place behind, with its
 * number, title and a line about it, the same photographs the page travels through
 * (css/components/world.css and the theme files pick them, by day or by night).
 *
 * Picking a chapter slides the panel away while the page travels there.
 *
 * @param {HTMLDialogElement} dialog
 * @param {HTMLButtonElement} button the header button that opens it
 */
export function initChapters(dialog, button) {
    const links = [...dialog.querySelectorAll('a[data-chapter]')];
    const scenes = dialog.querySelector('.chapters__scenes');
    const caption = dialog.querySelector('.chapters__caption');
    const part = (name) => caption.querySelector(`.chapters__caption-${name}`);
    const still = matchMedia('(prefers-reduced-motion: reduce)');

    // One day and one night picture per chapter, fetched only when first shown.
    const pictures = new Map(
        links.map((link) => {
            const id = link.dataset.chapter;
            const pair = {};
            for (const time of ['day', 'night']) {
                const scene = document.createElement('div');
                scene.className = `world__scene world__scene--${id} world__scene--${time}`;
                scenes.append(scene);
                pair[time] = scene;
            }
            return [id, pair];
        }),
    );

    let shown = '';
    const preview = (link) => {
        const id = link.dataset.chapter;
        const time = currentTime();
        for (const [key, pair] of pictures) {
            pair.day.classList.toggle('is-active', key === id && time === 'day');
            pair.night.classList.toggle('is-active', key === id && time === 'night');
        }
        pictures.get(id)[time].classList.add('is-loaded');
        links.forEach((other) => other.classList.toggle('is-previewed', other === link));
        if (id === shown) return;
        shown = id;
        caption.dataset.chapter = id; // the Tsushima theme sets the chapter's kanji behind its title
        part('num').textContent = link.querySelector('.chapters__num').textContent;
        part('title').textContent = t(link.dataset.title, link.dataset.ghostTitle);
        part('plain').textContent = link.querySelector('.nav__plain').textContent;
        part('blurb').textContent = link.querySelector('.chapters__blurb').textContent;
        // run the title's brush-in again for the new chapter
        caption.classList.remove('is-changing');
        void caption.offsetWidth;
        caption.classList.add('is-changing');
    };

    links.forEach((link, i) => link.parentElement.style.setProperty('--i', String(i + 1))); // the stagger in
    for (const link of links) {
        link.addEventListener('pointerenter', () => preview(link));
        link.addEventListener('focus', () => preview(link));
    }

    const cutscene = initCutscene(dialog);
    dialog.querySelector('[data-chapters="close"]').addEventListener('click', cutscene.close);
    // The stage beside the panel is part of the dialog, so a click there closes it too.
    dialog.querySelector('.chapters__stage').addEventListener('click', cutscene.close);

    const open = () => {
        const here = links.find((link) => link.hasAttribute('aria-current')) ?? links[1]; // else the projects
        cutscene.open();
        button.setAttribute('aria-expanded', 'true');
        shown = '';
        preview(here);
        here.focus({ preventScroll: true });
        document.dispatchEvent(new CustomEvent(CHAPTERS_EVENT));
    };
    button.addEventListener('click', open);
    dialog.addEventListener('close', () => button.setAttribute('aria-expanded', 'false'));

    // The place of the most likely pick starts loading as the pointer nears the button.
    button.addEventListener(
        'pointerenter',
        () => pictures.get(links[1].dataset.chapter)[currentTime()].classList.add('is-loaded'),
        { once: true },
    );

    // Picking a chapter: the panel slides away while the page travels there.
    dialog.addEventListener('click', (event) => {
        const link = event.target instanceof Element ? event.target.closest('a[data-chapter]') : null;
        if (!link) return;
        event.preventDefault();
        const target = document.getElementById(link.dataset.chapter);
        cutscene.close();
        if (!target) return;
        history.replaceState(null, '', `#${target.id}`);
        target.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    });
}
