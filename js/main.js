/* Entry point: wires data and modules to the markup in index.html. */
import { projects } from './data/projects.js';
import { satchel } from './data/satchel.js';
import { dispatches, sideTrails } from './data/dispatches.js';
import { landmarks } from './data/territory.js';
import { $ } from './utils/dom.js';
import { askForTilt } from './utils/pointer.js';
import { initTimeOfDay } from './modules/time-of-day.js';
import { initParticles } from './modules/particles.js';
import { initAmbient } from './modules/ambient.js';
import { initNav } from './modules/nav.js';
import { initChapters } from './modules/chapters.js';
import { renderBounties } from './modules/bounties.js';
import { initDossier } from './modules/dossier.js';
import { renderTerritory } from './modules/territory.js';
import { renderGazette } from './modules/gazette.js';
import { renderSatchel } from './modules/satchel.js';
import { createBanner } from './modules/banner.js';
import { initTelegraph, initCopyButtons } from './modules/telegraph.js';
import { initPapers } from './modules/papers.js';
import { initReveal } from './modules/reveal.js';
import { initTilt } from './modules/tilt.js';
import { initTheme } from './modules/theme.js';
import { initBird } from './modules/bird.js';
import { initScenery } from './modules/scenery.js';
import { initWorld } from './modules/world.js';
import { initFog } from './modules/fog.js';
import { initTitle } from './modules/title.js';
import { initLantern } from './modules/lantern.js';

initTimeOfDay($('#time-toggle'));
initAmbient($('#sound-toggle'));
initTitle($('#title-card')); // early: a first visit's arrival clears as soon as it can
initParticles($('#fx-particles'), $('#top'));
initNav($('#menu-btn'), $('#chapters'));
initChapters($('#chapters'), $('#menu-btn'));

// iPhones only let the hero's depth follow the phone's tilt after asking, from inside a tap.
// Ask on a tap on the scenery itself, never on the way to a link or button.
const askOnSceneTap = (event) => {
    if (event.target instanceof Element && event.target.closest('a, button')) return;
    $('#top').removeEventListener('click', askOnSceneTap);
    askForTilt();
};
$('#top').addEventListener('click', askOnSceneTap);

const openDossier = initDossier($('#dossier'), projects);
renderBounties($('#bounty-list'), projects);
// Anything marked data-project opens that dossier: posters, photographs, honours.
document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-project]');
    if (opener) openDossier(opener.dataset.project);
});
renderTerritory($('#territory-map'), $('#territory-caption'), landmarks, openDossier);
renderGazette($('#gazette-stories'), dispatches, sideTrails);
renderSatchel($('#satchel-grid'), $('#satchel-detail'), satchel);
initPapers($('#papers-view'));
const showBanner = createBanner($('#banner'));
initTelegraph($('#telegram-form'), showBanner, initBird($('#bird-perch')));
initCopyButtons(showBanner);
// After rendering, so the themed words reach the bounties and the Gazette too.
initTheme($('#realm-toggle'));

$('#year').textContent = String(new Date().getFullYear());

// Motion last, once every section has been rendered.
initScenery($('#top'));
initWorld($('#world'));
initFog($('#fx-fog'));
initLantern($('#fx-fog'));
initReveal();
initTilt();

// What can wait until the page is in: the hero in depth and the interaction sounds,
// fetched only then, so they never compete with the first screen.
const later = (task) => {
    const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(task, { timeout: 2500 }) : setTimeout(task, 400));
    if (document.readyState === 'complete') idle();
    else addEventListener('load', idle, { once: true });
};
later(() => import('./modules/depth.js').then(({ initDepth }) => initDepth($('#top'))));
later(() => import('./modules/foley.js').then(({ initFoley }) => initFoley()));
