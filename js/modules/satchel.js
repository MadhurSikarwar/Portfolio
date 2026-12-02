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

    // The slot's name comes from its printed label (plus the full name for screen
    // readers when it says more), so what people see is what they can say or hear.
    const slots = items.map((item, index) =>
        el('li', {}, [
            el('button', { class: 'satchel__slot', type: 'button', 'data-index': String(index) }, [
                el('span', { class: 'satchel__mark', 'aria-hidden': 'true' }, [item.mark]),
                el('span', { class: 'satchel__label' }, [item.label]),
                item.name !== item.label ? el('span', { class: 'visually-hidden' }, [`: ${item.name}`]) : null,
            ]),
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
