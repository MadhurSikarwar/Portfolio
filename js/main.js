/* Entry point: wires data and modules to the markup in index.html. */
import { projects } from './data/projects.js';
import { satchel } from './data/satchel.js';
import { dispatches } from './data/dispatches.js';
import { landmarks } from './data/territory.js';
import { $ } from './utils/dom.js';
import { initTimeOfDay } from './modules/time-of-day.js';
import { initParticles } from './modules/particles.js';
import { initAmbient } from './modules/ambient.js';
import { initNav } from './modules/nav.js';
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

initTimeOfDay($('#time-toggle'));
initAmbient($('#sound-toggle'));
initParticles($('#hero-particles'));
initNav($('#menu-btn'), $('#nav-links'));

const openDossier = initDossier($('#dossier'), projects);
renderBounties($('#bounty-list'), projects, openDossier);
renderTerritory($('#territory-map'), $('#territory-caption'), landmarks, openDossier);
renderGazette($('#gazette-stories'), dispatches);
renderSatchel($('#satchel-grid'), $('#satchel-detail'), satchel);
initPapers($('#papers-view'));
const showBanner = createBanner($('#banner'));
initTelegraph($('#telegram-form'), showBanner);
initCopyButtons(showBanner);
// After rendering, so the themed words reach the bounties and the Gazette too.
initTheme($('#realm-toggle'));

$('#year').textContent = String(new Date().getFullYear());

// Motion last, once every section has been rendered.
initReveal();
initTilt();
