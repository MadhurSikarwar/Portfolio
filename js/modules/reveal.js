/**
 * Scroll choreography: each piece of the page plays its entrance once, when it
 * first comes on screen (see css/components/motion.css for the animations).
 *
 * Nothing is hidden until this runs (it adds `reveal-ready` to <html>), so the
 * page is complete without JavaScript, and it does nothing for visitors who
 * ask for reduced motion.
 */
const REVEALS = [
    ['.section__title', 'title'],
    ['.section__lede', 'fade'],
    ['.journal, .territory, .gazette, .satchel, .telegram, .trails, .papers__tag, .bounty', 'slide'],
    ['.papers__sheet', 'rise'],
    ['.papers__actions', 'fade'],
];

/*
 * Which side each sliding piece rides in from (-1 left, 1 right). The big
 * chapter pieces take turns down the page; pieces that sit side by side come
 * in from their own side, and the bounty posters alternate one by one.
 */
const SIDES = [
    ['.journal, .gazette, .telegram, .papers__tag--left', -1],
    ['.territory, .satchel, .trails, .papers__tag--right', 1],
];

export function initReveal() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

    const targets = [];
    for (const [selector, kind] of REVEALS) {
        for (const node of document.querySelectorAll(selector)) {
            node.dataset.reveal = kind;
            targets.push(node);
        }
    }
    for (const [selector, side] of SIDES) {
        for (const node of document.querySelectorAll(selector)) node.style.setProperty('--from', side);
    }
    document.querySelectorAll('.bounty').forEach((node, index) => {
        node.style.setProperty('--from', index % 2 ? 1 : -1);
    });

    const pending = new Set(targets);
    const reveal = (node) => {
        if (!pending.delete(node)) return;
        node.classList.add('is-revealed');
        observer.unobserve(node);
        if (!pending.size) window.removeEventListener('scroll', onScroll);
    };

    const observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) if (entry.isIntersecting) reveal(entry.target);
        },
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );

    // Safety net: a fast fling or a jump can cross an element between observer
    // callbacks, which would leave it invisible. After each scroll frame, show
    // anything that is on screen or already scrolled past.
    let frame = 0;
    const sweep = () => {
        frame = 0;
        const viewport = window.innerHeight;
        for (const node of pending) {
            if (node.getBoundingClientRect().top < viewport) reveal(node);
        }
    };
    const onScroll = () => {
        if (!frame) frame = requestAnimationFrame(sweep);
    };

    for (const node of targets) observer.observe(node);
    window.addEventListener('scroll', onScroll, { passive: true });
    sweep(); // anything already on screen (e.g. arriving on a #link) shows straight away

    document.documentElement.classList.add('reveal-ready');
}
