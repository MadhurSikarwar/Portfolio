import { TIME_EVENT, currentTime } from './time-of-day.js';
import { THEME_EVENT, currentTheme } from './theme.js';
import { pointer, moving, stir } from '../utils/pointer.js';

/*
 * Drifting mist between the photographs and the page, drawn by the GPU.
 *
 * A fragment shader warps fractal noise through itself (domain warping), which
 * gives the slow rolling folds real fog has rather than the flat blobs of a
 * scrolled cloud image. It thickens towards the ground, drifts with the wind,
 * and lags a little behind the scroll so it reads as air in front of the far
 * scenery. The colour follows the light: moonlit blue or warm dust on the
 * frontier, ember-lit smoke at dusk or pale morning mist on Tsushima.
 * A moving mouse or finger stirs it: the fog curls around the hand, harder the
 * faster it moves, and thins a little where it passes.
 *
 * Cheap by design: drawn at a fraction of the screen's pixels (fog has no fine
 * detail), at most 30 frames a second, and not at all while the tab is hidden.
 * Without WebGL the canvas stays empty; with reduced motion one still frame.
 */

const LIGHT = {
    'rdr-night': { colour: [0.46, 0.53, 0.64], amount: 0.5 },
    'rdr-day': { colour: [0.98, 0.8, 0.56], amount: 0.34 },
    'ghost-night': { colour: [0.93, 0.6, 0.46], amount: 0.42 },
    'ghost-day': { colour: [0.96, 0.94, 0.88], amount: 0.46 },
};
const SCALE = 0.4; // fraction of CSS pixels drawn
const FRAME_MS = 1000 / 30;
const EASE = 1 / 1.6; // light changes over ~1.6s, as the photos do

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAGMENT = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec3 uColour;
uniform float uAmount;
uniform vec2 uHand;    // the pointer, in the same 0..1 screen space as uv (y up)
uniform float uHandOn; // 0 while the pointer rests or is away
uniform float uStir;   // how hard it is moving, 0..1

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
    return v;
}
void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    float aspect = uRes.x / uRes.y;
    vec2 p = vec2(uv.x * aspect, uv.y) * 1.8;
    // the hand: a swirl around it, as air pushed through smoke curls
    vec2 rel = p - vec2(uHand.x * aspect, uHand.y) * 1.8;
    float hand = exp(-dot(rel, rel) * 5.0) * uHandOn;
    p += vec2(-rel.y, rel.x) * hand * (0.25 + uStir * 1.1);
    p.y -= uScroll * 0.35;
    float t = uTime;
    vec2 q = vec2(fbm(p + vec2(t * 0.045, 0.0)), fbm(p + vec2(5.2, 1.3) - vec2(t * 0.03, t * 0.01)));
    float f = fbm(p + 1.7 * q + vec2(t * 0.07, 0.0));
    float ground = smoothstep(1.0, 0.0, uv.y);
    float d = smoothstep(0.42, 0.98, f) * (0.3 + 0.7 * ground * ground);
    float a = d * uAmount * (1.0 - hand * 0.35);
    gl_FragColor = vec4(uColour * a, a);
}`;

/** @param {HTMLCanvasElement} canvas */
export function initFog(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) return;
    const program = link(gl);
    if (!program) return;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one triangle covers the screen
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['uRes', 'uTime', 'uScroll', 'uColour', 'uAmount', 'uHand', 'uHandOn', 'uStir'].map((n) => [n, gl.getUniformLocation(program, n)]));

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const key = () => `${currentTheme()}-${currentTime()}`;
    let light = { ...LIGHT[key()], colour: [...LIGHT[key()].colour] };
    let target = LIGHT[key()];
    let frame = 0;
    let last = 0;
    let shown = 0;
    let clock = Math.random() * 100;
    let handOn = 0;

    const resize = () => {
        canvas.width = Math.max(1, Math.round(canvas.clientWidth * SCALE));
        canvas.height = Math.max(1, Math.round(canvas.clientHeight * SCALE));
        gl.viewport(0, 0, canvas.width, canvas.height);
        if (still) draw();
    };

    const draw = () => {
        gl.uniform2f(u.uRes, canvas.width, canvas.height);
        gl.uniform1f(u.uTime, clock);
        gl.uniform1f(u.uScroll, scrollY / Math.max(innerHeight, 1));
        gl.uniform3fv(u.uColour, light.colour);
        gl.uniform1f(u.uAmount, light.amount);
        gl.uniform2f(u.uHand, pointer.x / Math.max(innerWidth, 1), 1 - pointer.y / Math.max(innerHeight, 1));
        gl.uniform1f(u.uHandOn, handOn);
        gl.uniform1f(u.uStir, stir());
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const tick = (now) => {
        frame = requestAnimationFrame(tick);
        if (now - shown < FRAME_MS) return;
        const dt = Math.min((now - last) / 1000, 0.1);
        last = shown = now;
        clock += dt;
        const k = Math.min(1, dt * EASE * 2);
        light.amount += (target.amount - light.amount) * k;
        light.colour = light.colour.map((c, i) => c + (target.colour[i] - c) * k);
        const there = moving() && pointer.x > -1000 ? 1 : 0;
        handOn += (there - handOn) * Math.min(1, dt * 2.5);
        draw();
    };

    const start = () => {
        if (still || frame || document.hidden) return;
        last = shown = performance.now();
        frame = requestAnimationFrame(tick);
    };
    const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
    };
    const relight = () => {
        target = LIGHT[key()];
        if (still) {
            light = { ...target, colour: [...target.colour] };
            draw();
        }
    };

    new ResizeObserver(resize).observe(canvas);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    document.addEventListener(TIME_EVENT, relight);
    document.addEventListener(THEME_EVENT, relight);
    if (still) addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true });
    canvas.classList.add('is-on');
    resize();
    start();
}

function link(gl) {
    const shader = (type, source) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, source);
        gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, VERTEX);
    const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    return program;
}
