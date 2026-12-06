/*
 * Where the visitor is looking from: one shared reading of the mouse, the
 * finger and the phone's tilt, for the effects that answer them (the hero's
 * depth, the lantern, the fog, the embers and leaves).
 *
 * Listeners are passive and only store numbers; each effect reads them in its
 * own animation frame, so moving the mouse never does work of its own.
 *
 *   pointer.x, pointer.y    last position in CSS pixels (far off screen until seen)
 *   pointer.fine            a mouse or pen (not a finger)
 *   moving()                moved within the last few seconds
 *   stir()                  0..1, how hard the pointer is moving now (decays)
 *   look(seconds)           -1..1 each way: where to lean the view
 */

const REST_MS = 3500; // after this long without moving, the view drifts on its own
const TILT_RANGE = 18; // degrees of tilt for a full lean

const state = {
    x: -1e4,
    y: -1e4,
    at: -1e9,
    energy: 0,
    energyAt: 0,
    tilt: null, // { x, y } in -1..1 once the gyroscope reports
    tiltAt: -1e9,
    base: null, // how the phone was held at first: tilt is measured from there
};

export const pointer = {
    get x() {
        return state.x;
    },
    get y() {
        return state.y;
    },
    fine: matchMedia('(pointer: fine)').matches,
};

const now = () => performance.now();

addEventListener(
    'pointermove',
    (event) => {
        const t = now();
        const dist = state.at > t - 200 ? Math.hypot(event.clientX - state.x, event.clientY - state.y) : 0;
        state.energy = stir() + dist / 260;
        state.energy = Math.min(1, state.energy);
        state.energyAt = t;
        state.x = event.clientX;
        state.y = event.clientY;
        state.at = t;
    },
    { passive: true },
);

// The mouse left the window: nothing to light or push any more. (Capture phase, so
// this runs before anyone else's pointerleave handler reads the position.)
document.documentElement.addEventListener(
    'pointerleave',
    () => {
        state.x = state.y = -1e4;
        state.at = -1e9;
    },
    true,
);

/** Moved within the last few seconds. */
export const moving = () => now() - state.at < REST_MS;

/** How hard the pointer is moving right now, 0..1, dying away over about a second. */
export function stir() {
    return state.energy * Math.exp(-(now() - state.energyAt) / 700);
}

/**
 * Where to lean the view, -1..1 each way: the phone's tilt if it reports one,
 * else the mouse, else a slow wander so the scene still breathes on its own.
 * @param {number} seconds  a running clock, for the wander
 */
export function look(seconds) {
    if (state.tilt && now() - state.tiltAt < 2000) return state.tilt;
    if (pointer.fine && moving()) {
        return { x: (state.x / innerWidth) * 2 - 1, y: (state.y / innerHeight) * 2 - 1 };
    }
    return { x: Math.sin(seconds * 0.23) * 0.5, y: Math.sin(seconds * 0.17 + 1.3) * 0.3 };
}

/* ---------- The phone's tilt ---------- */

const clamp = (v) => Math.max(-1, Math.min(1, v));

function onTilt(event) {
    if (event.beta == null || event.gamma == null) return;
    // measured from how the phone was first held, drifting back towards it slowly,
    // so it works lying down, sitting up or walking about
    if (!state.base) state.base = { beta: event.beta, gamma: event.gamma };
    state.base.beta += (event.beta - state.base.beta) * 0.004;
    state.base.gamma += (event.gamma - state.base.gamma) * 0.004;
    state.tilt = {
        x: clamp((event.gamma - state.base.gamma) / TILT_RANGE),
        y: clamp((event.beta - state.base.beta) / TILT_RANGE),
    };
    state.tiltAt = now();
}

const DOE = window.DeviceOrientationEvent;
const needsAsking = typeof DOE?.requestPermission === 'function'; // iOS Safari

// Elsewhere the tilt is simply there; on iOS it waits for permission (askForTilt).
if (DOE && !needsAsking && !pointer.fine) addEventListener('deviceorientation', onTilt, { passive: true });

/**
 * iOS asks before a page may read the tilt, and only from inside a tap.
 * Call this from a click or touch handler; it does nothing elsewhere.
 */
export function askForTilt() {
    if (!needsAsking || pointer.fine) return;
    DOE.requestPermission()
        .then((answer) => {
            if (answer === 'granted') addEventListener('deviceorientation', onTilt, { passive: true });
        })
        .catch(() => {
            /* refused or not from a tap: the view keeps its slow wander */
        });
}
