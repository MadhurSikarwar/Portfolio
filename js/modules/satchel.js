import { el } from '../utils/dom.js';

/**
 * Skills as a satchel inventory: a grid of stitched slots, and a detail strip
 * below that shows the selected item, like the game's inventory screen.
 * Slots are buttons; arrow keys move between them.
 *
 * @param {HTMLElement} grid
 * @param {HTMLElement} detail  Contains [data-item="name"], [data-item="kind"], [data-item="note"].
 * @param {import('../data/satchel.js').SatchelItem[]} items
 */
export function renderSatchel(grid, detail, items) {
    const name = detail.querySelector('[data-item="name"]');
    const kind = detail.querySelector('[data-item="kind"]');
    const note = detail.querySelector('[data-item="note"]');

    const slots = items.map((item, index) =>
        el('li', {}, [
            el(
                'button',
                { class: 'satchel__slot', type: 'button', 'data-index': String(index), 'aria-label': slotName(item) },
                [el('span', { class: 'satchel__mark', 'aria-hidden': 'true' }, [item.mark])],
            ),
        ]),
    );
    grid.replaceChildren(...slots);
    const buttons = [...grid.querySelectorAll('.satchel__slot')];

    const select = (index) => {
        const item = items[index];
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
        name.textContent = item.name;
        kind.textContent = item.kind;
        note.textContent = item.note;
    };

    grid.addEventListener('click', (event) => {
        const button = event.target.closest('.satchel__slot');
        if (button) select(Number(button.dataset.index));
    });

    // Hovering previews an item, like pointing at it in the game.
    grid.addEventListener('pointerover', (event) => {
        const button = event.target.closest('.satchel__slot');
        if (button && event.pointerType === 'mouse') select(Number(button.dataset.index));
    });

    grid.addEventListener('keydown', (event) => {
        const current = buttons.indexOf(document.activeElement);
        if (current < 0) return;
        const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = Math.min(buttons.length - 1, Math.max(0, current + step));
        buttons[next].focus();
        select(next);
    });

    select(0);
}

/**
 * Accessible name for a slot. It must contain the visible mark so voice-control
 * users can say what they see ("click TS"): "Python" already contains "Py",
 * but "TS" becomes "TS, TypeScript".
 */
function slotName(item) {
    return item.name.toLowerCase().includes(item.mark.toLowerCase()) ? item.name : `${item.mark}, ${item.name}`;
}
