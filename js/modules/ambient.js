import { TIME_EVENT, currentTime } from './time-of-day.js';
import { THEME_EVENT, currentTheme } from './theme.js';

/*
 * Ambient soundscape, synthesised live with the Web Audio API, so there are
 * no audio files to download or license.
 *   Night: two crickets and a crackling campfire.
 *   Day:   wind through the grass and occasional birdsong.
 *   Winter (the surprise theme, day or night): a howling gale and a hearth,
 *   with a war horn when the realm changes.
 *
 * Off by default (browsers only allow audio after a click anyway). The
 * scenes sit on separate buses that crossfade when the time or theme changes.
 */

const MASTER_LEVEL = 0.8;
const FADE = 1.6; // seconds, matches --time-shift
const LOOKAHEAD = 0.4; // seconds of events scheduled ahead
const TICK_MS = 120;

/** @param {HTMLButtonElement} button */
export function initAmbient(button) {
    if (!('AudioContext' in window)) {
        button.hidden = true;
        return;
    }

    /** @type {ReturnType<typeof buildEngine> | null} */
    let engine = null;
    let on = false;

    const render = () => {
        button.setAttribute('aria-pressed', String(on));
        button.setAttribute('aria-label', on ? 'Turn ambient sound off' : 'Turn ambient sound on');
        button.classList.toggle('is-on', on);
    };

    button.addEventListener('click', async () => {
        on = !on;
        render();
        if (on) {
            engine ??= buildEngine();
            await engine.start();
        } else {
            await engine?.stop();
        }
    });

    document.addEventListener(TIME_EVENT, () => engine?.setScene());
    document.addEventListener(THEME_EVENT, () => {
        engine?.setScene();
        if (on && engine && currentTheme() === 'got') engine.horn();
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

    const buses = { night: ctx.createGain(), day: ctx.createGain(), winter: ctx.createGain() };
    const scene = () => (currentTheme() === 'got' ? 'winter' : currentTime());
    for (const [name, bus] of Object.entries(buses)) {
        bus.connect(master);
        bus.gain.value = name === scene() ? 1 : 0;
    }
    const { night, day, winter } = buses;

    const noise = makeNoiseBuffer(ctx, 2);
    const voices = [
        cricket(ctx, night, { pitch: 4300, rate: 0.9, pan: -0.5 }),
        cricket(ctx, night, { pitch: 4750, rate: 1.25, pan: 0.6 }),
        campfire(ctx, night, noise),
        wind(ctx, day, noise),
        birds(ctx, day),
        wind(ctx, winter, noise, { centre: 320, swing: 220, level: 0.2, q: 1.6 }),
        campfire(ctx, winter, noise),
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
            for (const [name, bus] of Object.entries(buses)) ramp(bus.gain, name === now ? 1 : 0, FADE, ctx);
        },
        horn() {
            warHorn(ctx, master);
        },
    };
}

/* ---------- Voices ---------- */

/** A cricket: bursts of three fast pulses of a high sine, repeated. */
function cricket(ctx, out, { pitch, rate, pan }) {
    const osc = ctx.createOscillator();
    osc.frequency.value = pitch;
    const amp = ctx.createGain();
    amp.gain.value = 0;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    const level = ctx.createGain();
    level.gain.value = 0.06;
    osc.connect(amp).connect(panner).connect(level).connect(out);
    osc.start();

    let next = ctx.currentTime + Math.random();
    return {
        schedule(until) {
            next = Math.max(next, ctx.currentTime); // never replay missed events after a pause
            while (next < until) {
                for (let i = 0; i < 3; i++) {
                    const t = next + i * 0.045;
                    amp.gain.setValueAtTime(0, t);
                    amp.gain.linearRampToValueAtTime(1, t + 0.008);
                    amp.gain.linearRampToValueAtTime(0, t + 0.03);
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

/** A war horn: two low, slightly detuned saws through a soft filter, one long swelling call. */
function warHorn(ctx, out) {
    const t = ctx.currentTime + 0.05;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, t);
    filter.frequency.linearRampToValueAtTime(900, t + 0.9);
    filter.frequency.linearRampToValueAtTime(400, t + 2.6);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.16, t + 0.6);
    env.gain.setValueAtTime(0.16, t + 1.8);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    filter.connect(env).connect(out);
    for (const detune of [-7, 6]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(98, t); // G2, bending up a little as the breath fills it
        osc.frequency.linearRampToValueAtTime(110, t + 0.5);
        osc.detune.value = detune;
        osc.connect(filter);
        osc.start(t);
        osc.stop(t + 2.9);
    }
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
