import { soundOn, audioContext } from './ambient.js';
import { THEME_EVENT } from './theme.js';
import { CHAPTERS_EVENT } from './chapters.js';

/*
 * Foley: short sounds for what the visitor does, synthesised like the ambience
 * (js/modules/ambient.js), so there are no files to fetch or license.
 *   Opening a project or the résumé:  paper lifted and handled.
 *   Crossing to Tsushima:             a katana drawn, the blade ringing.
 *   Riding home:                      two steps on boards, spur rowels jingling.
 *   Sending a message:                a telegraph sounder clicking out a few letters.
 *   Picking a skill or a map pin:     a soft wooden knock.
 *   Opening the chapter select:       a sweep of air as the panel slides in, and a low thud as it lands.
 * Only while the sound is on; quiet otherwise. Everything goes through one gentle
 * compressor so sounds that overlap never clip.
 */

let out = null;
let noise = null;

function play(sound) {
    if (!soundOn()) return;
    const ctx = audioContext();
    if (!ctx || ctx.state !== 'running') return;
    if (!out) {
        const squeeze = ctx.createDynamicsCompressor();
        squeeze.threshold.value = -14;
        squeeze.ratio.value = 4;
        squeeze.connect(ctx.destination);
        out = ctx.createGain();
        out.gain.value = 0.9;
        out.connect(squeeze);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    sound(ctx, out, ctx.currentTime + 0.01);
}

export function initFoley() {
    document.addEventListener('click', (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;
        if (target.closest('[data-project], [data-papers="open"]')) play(paper);
        else if (target.closest('.satchel__slot, .territory__pin')) play(knock);
    });
    document.addEventListener(CHAPTERS_EVENT, () => play(sweep));
    document.addEventListener(THEME_EVENT, (event) => play(event.detail.theme === 'ghost' ? katana : spurs));
    document.addEventListener('submit', (event) => {
        if (event.target instanceof HTMLFormElement && event.target.id === 'telegram-form') play(telegraph);
    });
}

/* ---------- The sounds ---------- */

/** Paper lifted: a breathy swish, then the crackle of handled fibres. */
function paper(ctx, out, t) {
    const swish = noiseSource(ctx, t, 0.5);
    const band = filter(ctx, 'bandpass', 1400, 0.7);
    band.frequency.exponentialRampToValueAtTime(3600, t + 0.3);
    const g = envelope(ctx, t, [[0.05, 0.2], [0.18, 0.12], [0.45, 0]]);
    swish.connect(band).connect(g).connect(out);

    const crackle = noiseSource(ctx, t, 0.5);
    const high = filter(ctx, 'highpass', 3000, 0.8);
    const grains = ctx.createGain();
    grains.gain.setValueAtTime(0, t);
    let at = t + 0.04;
    for (let i = 0; i < 12 && at < t + 0.42; i++) {
        const level = 0.04 + Math.random() * 0.09;
        grains.gain.setValueAtTime(0, at);
        grains.gain.linearRampToValueAtTime(level, at + 0.002);
        grains.gain.exponentialRampToValueAtTime(0.0001, at + 0.022);
        at += 0.025 + Math.random() * 0.03;
    }
    crackle.connect(high).connect(grains).connect(out);
}

/** A katana drawn: steel scraping out of the scabbard, rising, then the blade ringing on. */
function katana(ctx, out, t) {
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(-0.35, t);
    pan.pan.linearRampToValueAtTime(0.25, t + 0.4);
    pan.connect(out);

    const scrape = noiseSource(ctx, t, 0.45);
    const band = filter(ctx, 'bandpass', 1800, 7);
    band.frequency.exponentialRampToValueAtTime(6500, t + 0.3);
    scrape.connect(band).connect(envelope(ctx, t, [[0.04, 0.22], [0.27, 0.16], [0.36, 0]])).connect(pan);

    // A steel bar rings at inharmonic partials; close pairs beat slowly, which is the shimmer.
    const ring = t + 0.27;
    const base = 1180;
    const partials = [
        [1, 0.05],
        [2.76, 0.03],
        [5.4, 0.016],
        [8.93, 0.009],
    ];
    for (const [ratio, level] of partials) {
        for (const detune of [0, 1.7]) {
            const osc = ctx.createOscillator();
            osc.frequency.value = base * ratio + detune;
            const g = envelope(ctx, ring, [[0.004, level], [1.8 / ratio ** 0.4, 0]], true);
            osc.connect(g).connect(pan);
            osc.start(ring);
            osc.stop(ring + 2);
        }
    }
}

/** Riding home: two steps on boards, the spur rowels jingling with each. */
function spurs(ctx, out, t) {
    for (const step of [0, 0.42]) {
        const at = t + step;
        const boot = ctx.createOscillator();
        boot.frequency.setValueAtTime(110, at);
        boot.frequency.exponentialRampToValueAtTime(52, at + 0.12);
        boot.connect(envelope(ctx, at, [[0.006, 0.28], [0.16, 0]], true)).connect(out);
        boot.start(at);
        boot.stop(at + 0.2);

        const board = noiseSource(ctx, at, 0.1);
        board.connect(filter(ctx, 'lowpass', 500, 0.7)).connect(envelope(ctx, at, [[0.004, 0.16], [0.07, 0]])).connect(out);

        for (const delay of [0.03, 0.075, 0.13]) {
            const clink = at + delay + Math.random() * 0.02;
            for (const f of [4100, 5900, 7300]) {
                const osc = ctx.createOscillator();
                osc.frequency.value = f * (0.95 + Math.random() * 0.1);
                osc.connect(envelope(ctx, clink, [[0.002, 0.018], [0.1, 0]], true)).connect(out);
                osc.start(clink);
                osc.stop(clink + 0.12);
            }
        }
    }
}

/** The chapter select sliding in: air rushing past, rising from right to centre, then a soft landing. */
function sweep(ctx, out, t) {
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(0.7, t);
    pan.pan.linearRampToValueAtTime(0, t + 0.45);
    pan.connect(out);

    const air = noiseSource(ctx, t, 0.6);
    const band = filter(ctx, 'bandpass', 420, 1.1);
    band.frequency.exponentialRampToValueAtTime(2600, t + 0.38);
    air.connect(band).connect(envelope(ctx, t, [[0.22, 0.2], [0.55, 0]])).connect(pan);

    const land = t + 0.42;
    const thud = ctx.createOscillator();
    thud.frequency.setValueAtTime(95, land);
    thud.frequency.exponentialRampToValueAtTime(48, land + 0.18);
    thud.connect(envelope(ctx, land, [[0.008, 0.2], [0.24, 0]], true)).connect(out);
    thud.start(land);
    thud.stop(land + 0.3);
}

/** A telegraph sounder: the armature slaps down sharply and lifts back softer. */
function telegraph(ctx, out, t) {
    const unit = 0.06;
    const code = '-. ... . -. -'; // a few letters' worth of dots and dashes
    let at = t;
    for (const mark of code) {
        if (mark === ' ') {
            at += unit * 2;
            continue;
        }
        click(ctx, out, at, 0.14);
        at += mark === '-' ? unit * 3 : unit;
        click(ctx, out, at, 0.07);
        at += unit;
    }
}

function click(ctx, out, at, level) {
    const tap = noiseSource(ctx, at, 0.03);
    tap.connect(filter(ctx, 'bandpass', 1900, 3)).connect(envelope(ctx, at, [[0.001, level], [0.012, 0]])).connect(out);
    const body = ctx.createOscillator();
    body.frequency.value = 820;
    body.connect(envelope(ctx, at, [[0.001, level * 0.4], [0.02, 0]], true)).connect(out);
    body.start(at);
    body.stop(at + 0.03);
}

/** A soft wooden knock. */
function knock(ctx, out, t) {
    const wood = ctx.createOscillator();
    wood.frequency.setValueAtTime(640, t);
    wood.frequency.exponentialRampToValueAtTime(470, t + 0.06);
    wood.connect(envelope(ctx, t, [[0.003, 0.12], [0.08, 0]], true)).connect(out);
    const top = ctx.createOscillator();
    top.type = 'triangle';
    top.frequency.value = 1290;
    top.connect(envelope(ctx, t, [[0.002, 0.03], [0.04, 0]], true)).connect(out);
    for (const osc of [wood, top]) {
        osc.start(t);
        osc.stop(t + 0.1);
    }
}

/* ---------- Helpers ---------- */

function noiseSource(ctx, at, seconds) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.start(at, Math.random() * 0.4);
    src.stop(at + seconds);
    return src;
}

function filter(ctx, type, frequency, q) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    return f;
}

/**
 * A gain that starts silent at `at` and moves through [time after start, level]
 * points. `ring` makes the last fall exponential, as a struck thing decays.
 */
function envelope(ctx, at, points, ring = false) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    points.forEach(([after, level], i) => {
        const last = i === points.length - 1;
        if (last && ring) g.gain.exponentialRampToValueAtTime(0.0001, at + after);
        else g.gain.linearRampToValueAtTime(level, at + after);
    });
    return g;
}
