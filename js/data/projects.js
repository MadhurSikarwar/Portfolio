/**
 * Projects shown on the bounty board, in display order.
 * Descriptions are taken from each repository's README on github.com/MadhurSikarwar.
 * To add a project, append an object with the same shape; `live` may be null.
 *
 * @typedef {Object} Project
 * @property {string} id         Unique slug, used to open its detail view.
 * @property {string} title
 * @property {string} wantedFor  Short "wanted for ..." line, lower case.
 * @property {string} summary    One sentence for the poster.
 * @property {string[]} body     Paragraphs for the detail view.
 * @property {string[]} tools
 * @property {string} repo       GitHub URL.
 * @property {string|null} live  Deployed URL, or null.
 */

/** @type {Project[]} */
export const projects = [
    {
        id: 'resqmesh',
        title: 'ResQMesh',
        wantedFor: 'keeping word moving when the towers fall',
        summary: 'A self-healing mesh network and rescue-routing dashboard for disasters where phone networks are down.',
        body: [
            'ResQMesh keeps people connected after floods, earthquakes, landslides and building collapses, when cellular networks are gone or unreliable. ESP32 nodes form a mesh over ESP-NOW, using distance-vector routing with RSSI-based link costs, priority queues and heartbeat failure detection. When a node dies, routes heal around it within one update cycle.',
            'Each node also reads temperature, humidity, gas and battery level and raises alerts. A Flask and MQTT backend streams the live topology to a React dashboard, which plans rescue routes with Dijkstra, Bellman-Ford, BFS, DFS, Prim and branch-and-bound TSP.',
        ],
        tools: ['ESP32', 'ESP-NOW', 'C++', 'Flask', 'MQTT', 'React', 'TypeScript', 'NetworkX'],
        repo: 'https://github.com/MadhurSikarwar/ResQMesh',
        live: null,
    },
    {
        id: 'latticelock',
        title: 'LatticeLock',
        wantedFor: 'locking files against the quantum age',
        summary: 'Post-quantum protected files with access decisions anyone can verify.',
        body: [
            'LatticeLock is a file service that protects files with post-quantum cryptography: ML-KEM (FIPS 203) guards every protected read and ML-DSA (FIPS 204) signs device requests and audit checkpoints. Every access decision goes into a tamper-evident log, so anyone can verify it later.',
            'Workspaces can persist with encrypted live state in SQLite. Secure mode uses Windows DPAPI and refuses to downgrade if a key is missing, and rotated keys still let earlier decisions be verified.',
        ],
        tools: ['Python', 'Post-quantum crypto', 'SQLite'],
        repo: 'https://github.com/MadhurSikarwar/latticelock',
        live: null,
    },
    {
        id: 'findia',
        title: 'fIndia AI',
        wantedFor: 'reading the mood of the Indian markets',
        summary: 'A market intelligence terminal that scores Indian stock news with FinBERT.',
        body: [
            'fIndia AI is a full-stack fintech prototype for Indian stock markets. It pulls NSE and BSE prices and live financial news, and scores each headline as negative, neutral or positive with a 3-class FinBERT model.',
            'The model choice was measured, not assumed: on a hand-written set of Indian headlines the 3-class FinBERT scored 97.5%, against 70% for the earlier binary checkpoint. The app adds per-user watchlists, JWT sign-in, a context-aware chatbot and 39 automated regression tests.',
        ],
        tools: ['Python', 'FinBERT', 'FastAPI', 'React', 'MongoDB'],
        repo: 'https://github.com/MadhurSikarwar/fIndia-AI',
        live: 'https://findia-ai.vercel.app',
    },
    {
        id: 'swaralaya',
        title: 'Swaralaya',
        wantedFor: 'keeping time with the tanpura',
        summary: 'A practice studio and AI accompaniment lab for Indian classical musicians.',
        body: [
            'Swaralaya is a practice studio for Indian classical musicians. It runs real-time audio DSP in the browser through AudioWorklets.',
            'Behind it sits an asynchronous C++20 microservice built on Drogon, plus deep-learning source separation with Hybrid Demucs to pull instruments apart from a recording. The whole stack is containerised with Docker.',
        ],
        tools: ['C++20', 'Drogon', 'Web Audio API', 'Next.js', 'Demucs', 'Docker'],
        repo: 'https://github.com/MadhurSikarwar/Swarlaya-Music',
        live: 'https://swarlaya-music.vercel.app',
    },
    {
        id: 'kraken',
        title: 'Kraken: Dead Signal',
        wantedFor: 'escaping a cybernetic octopus',
        summary: 'A top-down survival horror game set in a flooded underwater research facility.',
        body: [
            'A 2D top-down survival and exploration horror game. A containment breach has freed a cybernetic octopus inside an underwater research facility, and it is hunting you.',
            "Hacking the facility's systems is the only way forward, but every hack makes noise that draws the creature closer. Built with Phaser 3, TypeScript and Vite, with separate systems for doors, hacking, noise and threat.",
        ],
        tools: ['TypeScript', 'Phaser 3', 'Vite'],
        repo: 'https://github.com/MadhurSikarwar/PromptArcade',
        live: 'https://prompt-arcade-gilt.vercel.app',
    },
];
