/*
 * Runs before first paint (classic blocking script in <head>) so the page
 * opens in the right time of day with no flash or crossfade on load.
 * Saved choice wins; otherwise day from 06:00 to 17:59 visitor local time.
 * Keep this tiny: it blocks rendering. The full logic is js/modules/time-of-day.js.
 *
 * It also restores the theme (js/modules/theme.js): ?theme=ghost or ?theme=rdr in
 * the address wins, then the saved choice. Only the hero photograph that will
 * actually be shown is fetched early; the others wait until they are asked for.
 */
(function () {
    var root = document.documentElement;
    var saved = null;
    try {
        saved = localStorage.getItem('time-of-day');
    } catch (e) {
        /* storage blocked: fall back to the clock */
    }
    var hour = new Date().getHours();
    var time = saved === 'day' || saved === 'night' ? saved : hour >= 6 && hour < 18 ? 'day' : 'night';
    if (time === 'day') root.classList.add('day');
    root.classList.add('has-' + time);

    var theme = null;
    var asked = /[?&]theme=(ghost|rdr)(?:&|$)/.exec(location.search);
    try {
        theme = asked ? asked[1] : localStorage.getItem('theme');
    } catch (e) {
        theme = asked ? asked[1] : null;
    }
    if (theme === 'ghost') root.setAttribute('data-theme', 'ghost');
    else theme = 'rdr';

    // Backdrops further down the page load as they come near (js/modules/scenery.js).
    if ('IntersectionObserver' in window) root.classList.add('lazy-scenery');

    // The same choice the hero rules in hero.css and ghost.css make (keep the three in step).
    window.heroScene = function (forTheme, forTime) {
        var name =
            forTheme === 'ghost'
                ? 'ghost/' + (forTime === 'day' ? 'ginkgo-day' : 'maple-moon')
                : 'scenery/' + (forTime === 'day' ? 'fields-day' : 'camp-night');
        var size = matchMedia('(max-width: 760px) and (orientation: portrait)').matches
            ? 'portrait'
            : matchMedia('(min-width: 761px) and (min-resolution: 1.5dppx), (min-width: 1921px)').matches
              ? '2880'
              : '1920';
        return 'assets/img/' + name + '-' + size + '.webp';
    };
    var link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.type = 'image/webp';
    link.href = window.heroScene(theme, time);
    document.head.appendChild(link);
})();
