/**
 * Projects shown on the bounty board. The first three (`featured: true`) get the
 * large posters.
 *
 * Every statement here comes from the project's README, its commit history or the
 * résumé. `shot` pictures are captures of the real software, built by
 * tools/project_shots.py (see assets/img/projects/CREDITS.md).
 * To add a project, append an object with the same shape; `live` may be null.
 *
 * @typedef {Object} Shot
 * @property {string} name     File stem in assets/img/projects/.
 * @property {string} [tag]    Two or three words printed on the card photograph.
 * @property {string} alt
 * @property {string} caption  Says what was captured and how, so nothing is overstated.
 *
 * @typedef {Object} Project
 * @property {string} id         Unique slug, used in the shareable address #wanted/<id>.
 * @property {string} title
 * @property {boolean} featured
 * @property {string} wantedFor  Short "wanted for ..." line, lower case.
 * @property {string} kind       Plain label: what sort of thing this is.
 * @property {string} summary    One sentence for the card.
 * @property {string} problem
 * @property {string} does
 * @property {string} role       Contribution, as far as the repository shows it.
 * @property {string} challenge  A real technical difficulty or decision.
 * @property {string} status
 * @property {string[]} limits
 * @property {string[]} proof    Checkable results.
 * @property {Shot[]} shots      The first one is the card photograph.
 * @property {string[]} tools
 * @property {string} repo       GitHub URL.
 * @property {string|null} live  Deployed URL, or null.
 */

/** @type {Project[]} */
export const projects = [
    {
        id: 'resqmesh',
        title: 'ResQMesh',
        featured: true,
        wantedFor: 'keeping word moving when the towers fall',
        kind: 'Disaster mesh network',
        summary: 'ESP32 nodes that route around failures, and a dashboard that plans rescue routes when phone networks are down.',
        problem: 'After floods, earthquakes, landslides and building collapses, cellular networks are often gone just when rescuers need them.',
        does: 'ESP32 nodes form a mesh over ESP-NOW and report temperature, humidity, gas and battery level. A Flask and MQTT backend streams the live topology to a React dashboard, which plans rescue routes with Dijkstra, Bellman-Ford, BFS, DFS, Prim and branch-and-bound TSP.',
        role: 'A team project. My commits in the shared repository cover the dashboard pages and styling, the backend app, the data-source manager and the node firmware configuration.',
        challenge: 'Routes have to repair themselves with no central controller. Nodes run distance-vector routing with link costs taken from signal strength, send a heartbeat every 2 seconds, drop a neighbour after 15 seconds of silence and immediately advertise the broken route, so traffic finds another way.',
        status: 'Academic prototype with a hardware mode and a no-hardware simulation mode.',
        limits: [
            'Mesh frames are not yet encrypted; that is listed as future work.',
            'Range is limited to what ESP-NOW reaches; LoRa links are future work.',
        ],
        proof: ['The dashboard picture below is the simulation mode, with generated nodes and readings.'],
        shots: [
            {
                name: 'resqmesh',
                tag: 'Simulation mode',
                alt: 'ResQMesh command centre showing a five-node mesh topology with link costs, delivery rate and latency',
                caption: 'Command centre in simulation mode, run locally. No hardware attached.',
            },
        ],
        tools: ['ESP32', 'ESP-NOW', 'C++', 'Flask', 'MQTT', 'React', 'TypeScript', 'NetworkX'],
        repo: 'https://github.com/MadhurSikarwar/ResQMesh',
        live: null,
    },
    {
        id: 'latticelock',
        title: 'LatticeLock',
        featured: true,
        wantedFor: 'locking files against the quantum age',
        kind: 'Post-quantum file protection',
        summary: 'Protected files with post-quantum proofs, and a tamper-evident log that names the rule behind every decision.',
        problem: 'A device is lost. Its access has to be revoked across several nodes, the other owners must keep reading their files, and every decision must be checkable afterwards.',
        does: 'ML-KEM-768 (FIPS 203) guards each protected read and ML-DSA-65 (FIPS 204) signs device requests, revocation lists and audit checkpoints. Every allow or deny goes into a hash-chained log, and a React console shows devices, nodes, verification and the log.',
        role: 'Built with three teammates for Yugaantar DevForge. Most commits in the repository are mine, including the authenticated gateway, audit-log archiving, encrypted persistent workspaces and the rebuilt web console.',
        challenge: 'Post-quantum signatures are large, about 3.3 KB each. Instead of signing every log entry, the log chains entries by hash and signs checkpoints: the first entry, every 16th, and after 60 quiet seconds. Anything the service cannot trust, such as a stale revocation list or a rolled-back state file, is denied.',
        status: 'Hackathon build: Top 2 in Track 4 at Yugaantar DevForge.',
        limits: [
            'The five-operation judged adapter does not authenticate its callers; the separate gateway does.',
            'The adapter does not encrypt files in transit.',
            'Local storage is the trust boundary, and secure mode needs Windows.',
            'The rule-based intrusion detector has been measured only on synthetic data.',
        ],
        proof: [
            '251 of 251 self-attack cases passed (README, run of 27 November 2026).',
            '1,057 tests passed on Windows, with 21 platform skips (README, 29 November 2026).',
            'Detector: 12,060 of 12,060 labels correct on a held-out synthetic set from the project’s own generator.',
        ],
        shots: [
            {
                name: 'latticelock',
                tag: 'Local run, synthetic data',
                alt: 'LatticeLock console overview: three devices, one revoked, fifteen access decisions charted as allowed or denied',
                caption: 'Console overview on a local run with synthetic data.',
            },
            {
                name: 'latticelock-audit',
                alt: 'LatticeLock audit log listing each request with its allow or deny decision and the policy rule that made it',
                caption: 'Audit log: each decision names the rule that made it. Synthetic data.',
            },
        ],
        tools: ['Python', 'ML-KEM', 'ML-DSA', 'SQLite', 'React', 'TypeScript'],
        repo: 'https://github.com/MadhurSikarwar/latticelock',
        live: null,
    },
    {
        id: 'findia',
        title: 'fIndia AI',
        featured: true,
        wantedFor: 'reading the mood of the Indian markets',
        kind: 'Market sentiment terminal',
        summary: 'Scores Indian stock headlines with FinBERT and sets them beside NSE and BSE prices.',
        problem: 'News about a stock arrives faster than anyone can read it, and a sentiment model that is quietly biased is worse than none.',
        does: 'Pulls NSE and BSE prices and financial news, scores each headline negative, neutral or positive with FinBERT, and adds per-user watchlists, JWT sign-in and a chatbot.',
        role: 'A team project. My commits fixed the sentiment pipeline, removed made-up placeholder figures, added the regression tests and evaluation script, and switched the default model after measuring it.',
        challenge: 'The first in-house checkpoint was binary and called almost every factual sentence negative: 17.5% accuracy on a 348-sentence held-out split of Financial PhraseBank. On 40 hand-written Indian headlines it scored 70%, against 97.5% for the 3-class ProsusAI FinBERT, which became the default. That set is small and hand-written: a smoke test, not a benchmark.',
        status: 'Working prototype with a hosted demo.',
        limits: [
            'No backtest has been run; the signal is not trading advice.',
            'Prices come from unofficial sources that can rate-limit or fail.',
            'The hosted demo can take a while to wake. When checked on 3 December 2026 it still named its model FinBERT-India, the older checkpoint, so its scores can differ from the repository.',
        ],
        proof: [
            '97.5% on 40 hand-written Indian headlines, against 70% for the earlier binary model.',
            '39 regression tests in the repository.',
        ],
        shots: [
            {
                name: 'findia',
                tag: 'Local run, 3 Dec 2026',
                alt: 'fIndia AI dashboard for Infosys with a bearish sentiment dial and a chart of price against sentiment',
                caption: 'Run locally from the repository with live Infosys data on 3 December 2026. Not investment advice.',
            },
        ],
        tools: ['Python', 'FinBERT', 'FastAPI', 'React', 'MongoDB'],
        repo: 'https://github.com/MadhurSikarwar/fIndia-AI',
        live: 'https://findia-ai.vercel.app',
    },
    {
        id: 'swaralaya',
        title: 'Swaralaya',
        featured: false,
        wantedFor: 'keeping time with the tanpura',
        kind: 'Music practice studio',
        summary: 'A browser practice studio for Indian classical musicians: lehra, tanpura, tuner and notation.',
        problem: 'Daily riyaz needs patient accompaniment in your own pitch and tempo.',
        does: 'A lehra player with sarangi, esraj, harmonium and sitar, a tanpura, a swar tuner, a notation editor, Carnatic tools and ear-training games. Stem separation with Hybrid Demucs runs behind a C++20 Drogon service.',
        role: 'My own repository: its commit history shows me as the sole contributor.',
        challenge: 'Changing the key and tempo of recorded instruments without wrecking them. Audio runs in AudioWorklets, with Kaiser-windowed sinc pitch shifting and WSOLA time stretching.',
        status: 'Deployed and usable in the browser.',
        limits: [
            'Stem separation and practise-along need the separate AI server, which the free hosting does not run.',
            'An educational project; the demonstration recordings are included for study.',
        ],
        proof: ['The lehra player is live: pick an instrument, a taal and a raag.'],
        shots: [
            {
                name: 'swaralaya',
                tag: 'Deployed app',
                alt: 'Swaralaya lehra player playing raag Bhimpalasi on sitar in Teentaal, with the sixteen-beat circle',
                caption: 'The deployed lehra player with raag Bhimpalasi selected.',
            },
        ],
        tools: ['C++20', 'Drogon', 'Web Audio API', 'Next.js', 'Demucs', 'Docker'],
        repo: 'https://github.com/MadhurSikarwar/Swarlaya-Music',
        live: 'https://swarlaya-music.vercel.app',
    },
    {
        id: 'kraken',
        title: 'Kraken: Dead Signal',
        featured: false,
        wantedFor: 'escaping a cybernetic octopus',
        kind: 'Survival horror game',
        summary: 'A top-down horror game in a flooded research facility, where every hack makes noise the creature can hear.',
        problem: 'A containment breach has freed a cybernetic octopus inside an underwater research facility, and it is hunting you.',
        does: 'Hack doors and systems to get through the facility while managing stamina, light and noise. Built with Phaser 3 and Three.js in TypeScript.',
        role: 'My own repository: every commit in it is mine.',
        challenge: 'Making the hunter feel as if it learns without any machine learning: the game tracks habits such as vent use, door seals and hiding in the dark, and changes what the creature does.',
        status: 'Playable browser build; guests can play without an account.',
        limits: ['Google sign-in is not configured on the hosted build.'],
        proof: ['Play it from the link below.'],
        shots: [
            {
                name: 'kraken',
                tag: 'Title screen',
                alt: 'Title screen of Kraken: Dead Signal with difficulty choices and the octopus drifting behind the menu',
                caption: 'Title screen of the deployed build.',
            },
        ],
        tools: ['TypeScript', 'Phaser 3', 'Three.js', 'Vite'],
        repo: 'https://github.com/MadhurSikarwar/PromptArcade',
        live: 'https://prompt-arcade-gilt.vercel.app',
    },
];
