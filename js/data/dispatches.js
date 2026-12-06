/**
 * Stories for the Gazette (the Izuhara Courier in the Tsushima theme): dated
 * development updates, newest first; the first is the lead story.
 *
 * Each one is a real change, dated from the commit it links to. Add a new entry
 * only for something that happened, and keep project descriptions on the bounty
 * board rather than repeating them here.
 *
 * @typedef {Object} Dispatch
 * @property {string} date      As printed, e.g. "29 November 2026".
 * @property {string} subject   Which project.
 * @property {string} headline
 * @property {string} body
 * @property {string} link      The commit or page that shows it.
 */

/** @type {Dispatch[]} */
export const dispatches = [
    {
        date: '29 November 2026',
        subject: 'LatticeLock',
        headline: 'The vault now survives a restart',
        body: 'Persistent encrypted workspaces, SQLite storage and resumable sessions went in. Reopen a workspace and earlier decisions still verify.',
        link: 'https://github.com/MadhurSikarwar/latticelock/commit/41459b2',
    },
    {
        date: '21 September 2026',
        subject: 'fIndia AI',
        headline: 'A biased model is retired',
        body: 'The in-house sentiment model read nearly everything as bad news. After measuring both, a 3-class FinBERT took its place.',
        link: 'https://github.com/MadhurSikarwar/fIndia-AI/commit/767f30c',
    },
    {
        date: '21 September 2026',
        subject: 'fIndia AI',
        headline: 'Live-market crash run down',
        body: 'An empty newest price candle during market hours was crashing the sentiment endpoint. Fixed, with a regression test to keep it fixed.',
        link: 'https://github.com/MadhurSikarwar/fIndia-AI/commit/dffdfe8',
    },
];

/** Other hackathon builds, listed as one line each. Facts from the profile README. */
export const sideTrails = [
    { name: 'Suraksha Intelligence', note: 'Property title-deed fraud checks (Suraksha Hackathon)', link: 'https://github.com/MadhurSikarwar/Suraksha-Hackathon' },
    { name: 'TideLine', note: 'Coastal pollution hotspot scoring (SustainX)', link: 'https://github.com/MadhurSikarwar/SustainX-Hackathon' },
    { name: 'Cheating detection', note: 'Face emotion and eye-movement tracking (Hacknite)', link: 'https://github.com/MadhurSikarwar/Emotion-Tracking-Hacknite-Hackathon-' },
];
