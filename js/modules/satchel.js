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

    // Up and down go to the nearest slot in the next row, measured on screen,
    // so they work for the grid and for the centred rows on phones alike.
    const verticalNeighbour = (current, direction) => {
        const here = buttons[current].getBoundingClientRect();
        const centre = (r) => r.left + r.width / 2;
        // Half a slot of slack: the selected slot is lifted a couple of pixels.
        const slack = here.height / 2;
        const others = buttons
            .map((button, index) => ({ index, rect: button.getBoundingClientRect() }))
            .filter(({ rect }) => (direction > 0 ? rect.top > here.top + slack : rect.top < here.top - slack));
        if (!others.length) return current;
        const tops = others.map(({ rect }) => rect.top);
        const rowTop = direction > 0 ? Math.min(...tops) : Math.max(...tops);
        return others
            .filter(({ rect }) => Math.abs(rect.top - rowTop) < slack)
            .reduce((best, c) =>
                Math.abs(centre(c.rect) - centre(here)) < Math.abs(centre(best.rect) - centre(here)) ? c : best,
            ).index;
    };

    grid.addEventListener('keydown', (event) => {
        const current = buttons.indexOf(document.activeElement);
        if (current < 0) return;
        let next;
        if (event.key === 'ArrowRight') next = Math.min(buttons.length - 1, current + 1);
        else if (event.key === 'ArrowLeft') next = Math.max(0, current - 1);
        else if (event.key === 'ArrowDown') next = verticalNeighbour(current, 1);
        else if (event.key === 'ArrowUp') next = verticalNeighbour(current, -1);
        else return;
        event.preventDefault();
        buttons[next].focus();
        select(next);
    });

    select(0);
}
