/*
 * Keeps the set cheap: backdrops further down the page are fetched only as they
 * come near, and the hero's looping effects rest while it is off screen or the
 * tab is hidden (css/components/motion.css).
 */

/** @param {HTMLElement} hero */
export function initScenery(hero) {
    const root = document.documentElement;
    const rest = () => root.classList.toggle('is-away', document.hidden);
    document.addEventListener('visibilitychange', rest);
    rest();

    if (!('IntersectionObserver' in window)) return;

    new IntersectionObserver(([entry]) => hero.classList.toggle('is-offstage', !entry.isIntersecting)).observe(hero);

    const near = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add('is-near');
                near.unobserve(entry.target);
            }
        },
        { rootMargin: '700px 0px' },
    );
    document.querySelectorAll('.scenic, .board, .realm-band').forEach((node) => near.observe(node));
}
