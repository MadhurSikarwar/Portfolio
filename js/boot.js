/*
 * Runs before first paint (classic blocking script in <head>) so the page
 * opens in the right time of day with no flash or crossfade on load.
 * Saved choice wins; otherwise day from 06:00 to 17:59 visitor local time.
 * Keep this tiny: it blocks rendering. The full logic is js/modules/time-of-day.js.
 */
(function () {
    var saved = null;
    try {
        saved = localStorage.getItem('time-of-day');
    } catch (e) {
        /* storage blocked: fall back to the clock */
    }
    var hour = new Date().getHours();
    var time = saved === 'day' || saved === 'night' ? saved : hour >= 6 && hour < 18 ? 'day' : 'night';
    if (time === 'day') document.documentElement.classList.add('day');
})();
