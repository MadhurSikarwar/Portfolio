import { el } from '../utils/dom.js';
import { t } from './theme.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const VIEW = { width: 1000, height: 625 };

/**
 * Territory map: trails drawn from home camp to each landmark, and a pin for
 * each one. Project pins open that project's dossier; the home pin shows a note.
 *
 * @param {HTMLElement} map          Wrapper holding the terrain image.
 * @param {HTMLElement} caption      Live region for the selected landmark's note.
 * @param {import('../data/territory.js').Landmark[]} landmarks
 * @param {(projectId: string) => void} openProject
 */
export function renderTerritory(map, caption, landmarks, openProject) {
    const home = landmarks.find((l) => l.home);

    const trails = document.createElementNS(SVG_NS, 'svg');
    trails.setAttribute('class', 'territory__trails');
    trails.setAttribute('viewBox', `0 0 ${VIEW.width} ${VIEW.height}`);
    trails.setAttribute('aria-hidden', 'true');
    for (const l of landmarks) {
        if (l === home) continue;
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', trailPath(home, l));
        trails.append(path);
    }

    const pins = landmarks.map((l) =>
        el(
            'button',
            {
                class: `territory__pin${l.home ? ' territory__pin--home' : ''}`,
                type: 'button',
                style: `left:${(l.x / VIEW.width) * 100}%;top:${(l.y / VIEW.height) * 100}%`,
                'data-id': l.id,
            },
            [el('span', { class: 'territory__label', 'data-ghost': l.ghostName }, [l.name])],
        ),
    );

    map.append(trails, ...pins);
    // Where the trails spread out from when the map scrolls in (motion.css)
    map.style.setProperty('--camp-x', `${(home.x / VIEW.width) * 100}%`);
    map.style.setProperty('--camp-y', `${(home.y / VIEW.height) * 100}%`);

    map.addEventListener('click', (event) => {
        const pin = event.target.closest('.territory__pin');
        if (!pin) return;
        const landmark = landmarks.find((l) => l.id === pin.dataset.id);
        if (landmark.project) openProject(landmark.project);
        else caption.textContent = `${t(landmark.name, landmark.ghostName)}: ${t(landmark.note, landmark.ghostNote)}`;
    });
}

/** A gently curved trail, bowed sideways so the routes don't look ruled. */
function trailPath(from, to) {
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const bow = 0.18;
    const cx = mx - dy * bow;
    const cy = my + dx * bow;
    return `M${from.x} ${from.y} Q${cx} ${cy} ${to.x} ${to.y}`;
}
