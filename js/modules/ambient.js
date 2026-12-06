import { TIME_EVENT, currentTime } from './time-of-day.js';
import { THEME_EVENT, currentTheme } from './theme.js';

/*
 * Ambient soundscape, synthesised live with the Web Audio API, so there are
 * no audio files to download or license.
 *   Night: two crickets and a crackling campfire.
 *   Day:   wind through the grass and occasional birdsong.
 *   Tsushima (the surprise theme): wind over the grass in gusts, a shakuhachi
 *   playing a few slow notes now and then, bell crickets at dusk, and a
 *   temple bell when you cross over.
 *
 * Off by default (browsers only allow audio after a click anyway). The
 * scenes sit on separate buses that crossfade when the time or theme changes.
 */

const MASTER_LEVEL = 0.8;
const FADE = 1.6; // seconds, matches --time-shift
const LOOKAHEAD = 0.4; // seconds of events scheduled ahead
const TICK_MS = 120;

/** @type {ReturnType<typeof buildEngine> | null} */
let engine = null;
let on = false;
let render = () => {};

/** Whether the visitor has the sound on (the interaction sounds in foley.js follow it). */
export const soundOn = () => on;

/** The page's one audio context, once sound has been turned on (shared with foley.js). */
export const audioContext = () => engine?.ctx ?? null;

/**
 * Turn the sound on or off, as the button does. Call it from inside a click or
 * key handler: browsers only let audio start from one.
 * @param {boolean} next
 */
export async function setSound(next) {
    if (!('AudioContext' in window) || next === on) return;
    on = next;
    render();
    if (on) {
        engine ??= buildEngine();
        await engine.start();
    } else {
        await engine?.stop();
    }
}

/** @param {HTMLButtonElement} button */
export function initAmbient(button) {
    if (!('AudioContext' in window)) {
        button.hidden = true;
        return;
    }

    render = () => {
        button.setAttribute('aria-pressed', String(on));
        button.setAttribute('aria-label', on ? 'Turn ambient sound off' : 'Turn ambient sound on');
        button.classList.toggle('is-on', on);
    };

    button.addEventListener('click', () => setSound(!on));

    document.addEventListener(TIME_EVENT, () => engine?.setScene());
    document.addEventListener(THEME_EVENT, () => {
        engine?.setScene();
        if (on && engine && currentTheme() === 'ghost') engine.bell();
    });

    // Don't play to an empty room.
    document.addEventListener('visibilitychange', () => {
        if (!engine || !on) return;
        document.hidden ? engine.ctx.suspend() : engine.ctx.resume();
    });

    render();
}

function buildEngine() {
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const buses = { night: ctx.createGain(), day: ctx.createGain(), island: ctx.createGain(), dusk: ctx.createGain() };
    // the island's wind and flute play day and night; its crickets only at dusk
    const scene = () => (currentTheme() === 'ghost' ? ['island', currentTime() === 'night' ? 'dusk' : ''] : [currentTime()]);
    for (const [name, bus] of Object.entries(buses)) {
        bus.connect(master);
        bus.gain.value = scene().includes(name) ? 1 : 0;
    }
    const { night, day, island, dusk } = buses;

    const noise = makeNoiseBuffer(ctx, 2);
    const voices = [
        cricket(ctx, night, { pitch: 4300, rate: 0.9, pan: -0.5 }),
        cricket(ctx, night, { pitch: 4750, rate: 1.25, pan: 0.6 }),
        campfire(ctx, night, noise),
        wind(ctx, day, noise),
        birds(ctx, day),
        wind(ctx, island, noise, { centre: 700, swing: 420, level: 0.16, q: 0.6 }),
        wind(ctx, island, noise, { centre: 2600, swing: 900, level: 0.035, q: 1.2 }), // the grass hiss on top
        shakuhachi(ctx, island, noise),
        cricket(ctx, dusk, { pitch: 4100, rate: 0.5, pan: -0.4, pulses: 1, length: 0.32, level: 0.035 }),
        cricket(ctx, dusk, { pitch: 4400, rate: 0.42, pan: 0.5, pulses: 1, length: 0.28, level: 0.03 }),
    ];

    let timer = 0;
    const schedule = () => {
        const until = ctx.currentTime + LOOKAHEAD;
        for (const voice of voices) voice.schedule?.(until);
    };

    return {
        ctx,
        async start() {
            await ctx.resume();
            schedule();
            timer = window.setInterval(schedule, TICK_MS);
            ramp(master.gain, MASTER_LEVEL, 0.8, ctx);
        },
        async stop() {
            ramp(master.gain, 0, 0.5, ctx);
            window.clearInterval(timer);
            await wait(550);
            await ctx.suspend();
        },
        setScene() {
            const now = scene();
            for (const [name, bus] of Object.entries(buses)) ramp(bus.gain, now.includes(name) ? 1 : 0, FADE, ctx);
        },
        bell() {
            templeBell(ctx, master);
        },
    };
}

/* ---------- Voices ---------- */

/**
 * A cricket: bursts of fast pulses of a high sine, repeated. The field cricket
 * chirps three short pulses; the bell cricket (suzumushi) rings one long "riin".
 */
function cricket(ctx, out, { pitch, rate, pan, pulses = 3, length = 0.03, level: loudness = 0.06 }) {
    const osc = ctx.createOscillator();
    osc.frequency.value = pitch;
    const amp = ctx.createGain();
    amp.gain.value = 0;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    const level = ctx.createGain();
    level.gain.value = loudness;
    osc.connect(amp).connect(panner).connect(level).connect(out);
    osc.start();

    let next = ctx.currentTime + Math.random();
    return {
        schedule(until) {
            next = Math.max(next, ctx.currentTime); // never replay missed events after a pause
            while (next < until) {
                for (let i = 0; i < pulses; i++) {
                    const t = next + i * 0.045;
                    amp.gain.setValueAtTime(0, t);
                    amp.gain.linearRampToValueAtTime(1, t + 0.008);
                    amp.gain.linearRampToValueAtTime(0, t + length);
                }
                next += (0.55 + Math.random() * 0.25) / rate;
            }
        },
    };
}

/** Campfire: a low filtered rumble plus random short crackles. */
function campfire(ctx, out, noise) {
    const bed = loopNoise(ctx, noise);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 380;
    const bedLevel = ctx.createGain();
    bedLevel.gain.value = 0.14;
    bed.connect(lowpass).connect(bedLevel).connect(out);

    const crackleFilter = ctx.createBiquadFilter();
    crackleFilter.type = 'highpass';
    crackleFilter.frequency.value = 1400;
    crackleFilter.connect(out);

    let next = ctx.currentTime;
    return {
        schedule(until) {
            next = Math.max(next, ctx.currentTime); // never replay missed events after a pause
            while (next < until) {
                const src = ctx.createBufferSource();
                src.buffer = noise;
                const env = ctx.createGain();
                const peak = 0.05 + Math.random() * 0.25;
                const len = 0.004 + Math.random() * 0.02;
                env.gain.setValueAtTime(peak, next);
                env.gain.exponentialRampToValueAtTime(0.0001, next + len);
                src.connect(env).connect(crackleFilter);
                src.start(next, Math.random() * 1.5, len + 0.01);
                // Crackles come in little clusters with pauses between.
                next += Math.random() < 0.7 ? 0.02 + Math.random() * 0.12 : 0.3 + Math.random() * 0.9;
            }
        },
    };
}

/** Wind: noise through a band-pass whose centre and level drift slowly. A higher Q howls. */
function wind(ctx, out, noise, { centre = 500, swing = 260, level: loudness = 0.12, q = 0.8 } = {}) {
    const src = loopNoise(ctx, noise);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = q;
    band.frequency.value = centre;
    const level = ctx.createGain();
    level.gain.value = loudness;
    src.connect(band).connect(level).connect(out);

    // Slow LFOs: gusts in pitch and loudness.
    const lfo = (rate, depth, param) => {
        const osc = ctx.createOscillator();
        osc.frequency.value = rate;
        const gain = ctx.createGain();
        gain.gain.value = depth;
        osc.connect(gain).connect(param);
        osc.start();
    };
    lfo(0.07, swing, band.frequency);
    lfo(0.11, loudness / 2, level.gain);
    return {};
}

/**
 * A temple bell (bonsho), struck once: a low hum with the uneven overtones of
 * cast bronze, each fading at its own pace, and a faint beat from the pairs of
 * close partials that makes a big bell's voice waver as it dies away.
 */
function templeBell(ctx, out) {
    const t = ctx.currentTime + 0.05;
    const base = 98;
    const partials = [
        [0.5, 0.5, 9], [1, 0.9, 7], [1.007, 0.5, 7], [1.47, 0.35, 4.5], [2.01, 0.42, 5],
        [2.74, 0.2, 3], [3.36, 0.14, 2.2], [4.1, 0.08, 1.6],
    ];
    const level = ctx.createGain();
    level.gain.value = 0.12;
    level.connect(out);
    for (const [ratio, gain, decay] of partials) {
        const osc = ctx.createOscillator();
        osc.frequency.value = base * ratio;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(gain, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        osc.connect(env).connect(level);
        osc.start(t);
        osc.stop(t + decay + 0.1);
    }
}

/**
 * A shakuhachi: a breathy bamboo flute. Every 9 to 20 seconds it plays a short
 * phrase from the minyo scale (D F G A C), each note starting a little flat and
 * bending up to pitch, swelling, gaining vibrato as it is held, with the breath
 * itself audible around the tone.
 */
function shakuhachi(ctx, out, noise) {
    const SCALE = [293.66, 349.23, 392, 440, 523.25, 587.33];
    const level = ctx.createGain();
    level.gain.value = 0.05;
    const panner = ctx.createStereoPanner();
    panner.pan.value = -0.2;
    const room = ctx.createBiquadFilter(); // a soft top, as if heard across a valley
    room.type = 'lowpass';
    room.frequency.value = 2400;
    level.connect(room).connect(panner).connect(out);

    const note = (t, freq, len) => {
        const tone = ctx.createOscillator();
        tone.type = 'triangle';
        tone.frequency.setValueAtTime(freq * 0.94, t);
        tone.frequency.exponentialRampToValueAtTime(freq, t + 0.35);
        const vib = ctx.createOscillator();
        vib.frequency.value = 5.2;
        const vibDepth = ctx.createGain();
        vibDepth.gain.setValueAtTime(0, t);
        vibDepth.gain.linearRampToValueAtTime(freq * 0.012, t + len);
        vib.connect(vibDepth).connect(tone.frequency);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(0.7, t + 0.25);
        env.gain.linearRampToValueAtTime(0.9, t + len * 0.6);
        env.gain.exponentialRampToValueAtTime(0.0001, t + len);
        tone.connect(env).connect(level);

        const breath = ctx.createBufferSource();
        breath.buffer = noise;
        const band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = freq * 2;
        band.Q.value = 3;
        const breathEnv = ctx.createGain();
        breathEnv.gain.setValueAtTime(0.0001, t);
        breathEnv.gain.exponentialRampToValueAtTime(0.5, t + 0.08); // the chiff of air at the start
        breathEnv.gain.exponentialRampToValueAtTime(0.12, t + 0.4);
        breathEnv.gain.exponentialRampToValueAtTime(0.0001, t + len);
        breath.connect(band).connect(breathEnv).connect(level);

        for (const node of [tone, vib]) {
            node.start(t);
            node.stop(t + len + 0.05);
        }
        breath.start(t, Math.random(), len + 0.05);
    };

    let next = ctx.currentTime + 3;
    return {
        schedule(until) {
            next = Math.max(next, ctx.currentTime);
            while (next < until) {
                let t = next;
                let step = Math.floor(Math.random() * 4);
                const count = 2 + Math.floor(Math.random() * 3);
                for (let i = 0; i < count; i++) {
                    const len = 1.2 + Math.random() * 1.8;
                    note(t, SCALE[step], len);
                    t += len + 0.15;
                    step = Math.min(SCALE.length - 1, Math.max(0, step + (Math.random() < 0.5 ? -1 : 1)));
                }
                next = t + 9 + Math.random() * 11;
            }
        },
    };
}

/** Birds: occasional phrases of two to four quick rising chirps. */
function birds(ctx, out) {
    let next = ctx.currentTime + 1.5;
    return {
        schedule(until) {
            next = Math.max(next, ctx.currentTime); // never replay missed events after a pause
            while (next < until) {
                const notes = 2 + Math.floor(Math.random() * 3);
                const base = 2400 + Math.random() * 1400;
                const pan = Math.random() * 1.6 - 0.8;
                for (let i = 0; i < notes; i++) {
                    chirp(ctx, out, next + i * (0.11 + Math.random() * 0.05), base * (1 + i * 0.06), pan);
                }
                next += 2.5 + Math.random() * 5;
            }
        },
    };
}

function chirp(ctx, out, t, freq, pan) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, t + 0.07);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.06, t + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    osc.connect(env).connect(panner).connect(out);
    osc.start(t);
    osc.stop(t + 0.1);
}

/* ---------- Helpers ---------- */

function makeNoiseBuffer(ctx, seconds) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
}

function loopNoise(ctx, buffer) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start();
    return src;
}

function ramp(param, value, seconds, ctx) {
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(value, now + seconds);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
