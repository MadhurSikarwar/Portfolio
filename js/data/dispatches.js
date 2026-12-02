/**
 * Hackathon reports for the Frontier Gazette. The first entry is the lead story.
 * Facts come from each repository's README. Results and dates are not in the
 * repos, so they are left out rather than guessed: add `result` (e.g. "Finalist")
 * and `date` (e.g. "March 2026") to an entry and they will be printed.
 *
 * @typedef {Object} Dispatch
 * @property {string} event
 * @property {string} headline
 * @property {string} body
 * @property {string} repo
 * @property {string} [result]
 * @property {string} [date]
 */

/** @type {Dispatch[]} */
export const dispatches = [
    {
        event: 'Yugaantar DevForge',
        headline: 'Files locked against the quantum age',
        body: 'Entered in Track 4 with LatticeLock: files protected by post-quantum cryptography, with every access decision recorded so anyone can verify it later.',
        repo: 'https://github.com/MadhurSikarwar/latticelock',
    },
    {
        event: 'Suraksha Hackathon',
        headline: 'Forged deeds caught at the bank counter',
        body: 'Suraksha Intelligence checks property title deeds for fraud with a multi-modal AI pipeline built on OpenCV and LayoutLM, behind a React and FastAPI app.',
        repo: 'https://github.com/MadhurSikarwar/Suraksha-Hackathon',
    },
    {
        event: 'SustainX',
        headline: 'Early warning for a dirty tide',
        body: 'TideLine scores coastal pollution hotspots from 0 to 100 using sewage load, population, debris history, citizen reports and satellite turbidity, for UN SDG 14.',
        repo: 'https://github.com/MadhurSikarwar/SustainX-Hackathon',
    },
    {
        event: 'Hacknite',
        headline: 'Wandering eyes spotted in the exam hall',
        body: 'A cheating detection system built around two trackers: one reads emotion from the face, the other follows eye movement.',
        repo: 'https://github.com/MadhurSikarwar/Emotion-Tracking-Hacknite-Hackathon-',
    },
];
