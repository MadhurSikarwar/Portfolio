/**
 * Landmarks on the territory map. Coordinates are in the map's 1000 x 625
 * viewBox (see assets/img/territory-map.svg), so pins and trails line up
 * with the drawn terrain. `project` links a pin to its bounty dossier.
 * This is an illustrated map of the work, not a geographic one.
 *
 * @typedef {Object} Landmark
 * @property {string} id
 * @property {string} name
 * @property {number} x
 * @property {number} y
 * @property {string} [project]  id from js/data/projects.js
 * @property {string} [note]     Shown for pins without a project.
 * @property {boolean} [home]
 */

/** @type {Landmark[]} */
export const landmarks = [
    { id: 'rvce', name: 'RVCE, Bengaluru', x: 500, y: 330, home: true, note: 'Home camp. Information Science, class of 2028.' },
    { id: 'resqmesh', name: 'ResQMesh Pass', x: 235, y: 165, project: 'resqmesh' },
    { id: 'latticelock', name: 'Fort LatticeLock', x: 770, y: 140, project: 'latticelock' },
    { id: 'findia', name: 'fIndia Exchange', x: 815, y: 390, project: 'findia' },
    { id: 'swaralaya', name: 'Swaralaya Springs', x: 205, y: 430, project: 'swaralaya' },
    { id: 'kraken', name: 'Kraken Bay', x: 560, y: 540, project: 'kraken' },
];
