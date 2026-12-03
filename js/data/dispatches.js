/**
 * Stories for the Frontier Gazette. The first entry is the lead story.
 * Facts come from each repository's README. Add `result` (e.g. "Finalist") and
 * `date` (e.g. "March 2026") to an entry and they will be printed in its dateline.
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
        event: 'Independent project',
        headline: 'Files locked against the quantum age',
        body: 'LatticeLock protects files with post-quantum cryptography and records every access decision in a tamper-evident log, so anyone can verify it later.',
        repo: 'https://github.com/MadhurSikarwar/latticelock',
    },
];
