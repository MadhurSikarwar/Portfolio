/**
 * Skills, shown as items in the satchel. Each item gets a slot with its
 * `mark` burned into the leather; selecting it shows the name and note.
 *
 * @typedef {Object} SatchelItem
 * @property {string} mark      1-3 characters burned into the slot, like an icon.
 * @property {string} label     Short readable name printed under the mark.
 * @property {string} name
 * @property {string} kind      Category line, e.g. "Language".
 * @property {string} note      Where it has been used. Keep it factual.
 */

/** @type {SatchelItem[]} */
export const satchel = [
    { mark: 'C', label: 'C', name: 'C', kind: 'Language', note: 'Fundamentals: memory, pointers and how programs really run.' },
    { mark: 'C++', label: 'C++', name: 'C++', kind: 'Language', note: "Data structures practice, Swaralaya's Drogon audio service and ResQMesh's ESP32 firmware." },
    { mark: 'Py', label: 'Python', name: 'Python', kind: 'Language', note: 'FinBERT scoring in fIndia AI, LatticeLock, and FastAPI and Flask backends.' },
    { mark: 'TS', label: 'TypeScript', name: 'TypeScript', kind: 'Language', note: 'The ResQMesh dashboard and the Kraken game.' },
    { mark: 'JS', label: 'JavaScript', name: 'JavaScript', kind: 'Language', note: 'Browser front ends, including real-time audio in Swaralaya.' },
    { mark: 'Re', label: 'React', name: 'React & Next.js', kind: 'Framework', note: 'Front ends for ResQMesh, fIndia AI and Swaralaya.' },
    { mark: 'API', label: 'FastAPI', name: 'FastAPI & Flask', kind: 'Framework', note: 'APIs and live WebSocket streams for fIndia AI and ResQMesh.' },
    { mark: 'AI', label: 'FinBERT', name: 'FinBERT & Demucs', kind: 'Machine learning', note: 'Market sentiment in fIndia AI and instrument separation in Swaralaya.' },
    { mark: 'Ph', label: 'Phaser', name: 'Phaser 3', kind: 'Game engine', note: 'Kraken: Dead Signal, a top-down survival horror game.' },
    { mark: '32', label: 'ESP32', name: 'ESP32', kind: 'Hardware', note: "Microcontrollers running ResQMesh's self-healing mesh and its sensors." },
    { mark: 'MQ', label: 'MQTT', name: 'MQTT', kind: 'Tool', note: "Message bus between ResQMesh's nodes and its dashboard." },
    { mark: 'Dk', label: 'Docker', name: 'Docker', kind: 'Tool', note: "Containers for Swaralaya's services." },
    { mark: 'DB', label: 'Databases', name: 'SQLite & MongoDB', kind: 'Storage', note: 'LatticeLock workspaces and fIndia AI watchlists.' },
    { mark: 'Git', label: 'Git', name: 'Git', kind: 'Tool', note: 'Version control for everything on this page.' },
];
