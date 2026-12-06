import { TIME_EVENT, currentTime } from './time-of-day.js';
import { THEME_EVENT, currentTheme } from './theme.js';
import { look } from '../utils/pointer.js';

/*
 * The hero photograph in depth (2.5D parallax).
 *
 * Each hero picture has a depth map (tools/depth_maps.py: white near, black far).
 * A WebGL canvas inside the scene redraws the photograph exactly where CSS drew
 * it, then shifts every pixel by its depth as the view leans: with the mouse on
 * a computer, the tilt of a phone, the scroll, or a slow wander when nothing
 * moves. Near things slide across far ones, so the picture reads as a place
 * with depth rather than wallpaper.
 *
 * Over the poster, a few out-of-focus specks (embers, dust, petals) drift at
 * the front of the scene and lean the furthest, the way a lens sees things
 * close to it.
 *
 * The canvas lives inside .hero__scene, so the scene's mask, grade, day/night
 * crossfade and scroll drift all apply to it unchanged. It is drawn over the
 * CSS picture and fades in once ready: if anything fails, the CSS picture is
 * simply what stays. Started after the page has loaded (never in the way of the
 * first paint); skipped for reduced motion, with Save-Data, or without WebGL;
 * paused while the hero is off screen or the tab hidden.
 */

const LEAN = 0.028; // how far the nearest things move at a full lean, as a fraction of the screen's height
const FOCUS = 0.32; // the depth that stays put: things nearer move with the lean, further against it
const MAX_PIXELS = 2.4e6; // cap the drawing buffer (a 4K screen does not need 4K of a soft photograph)
const FOLLOW = 3.2; // how quickly the view catches up with where it is asked to lean (per second)

const VERTEX = `
attribute vec2 a;
varying vec2 vUv;
void main() {
    vUv = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); // 0..1 from the top left, like CSS
    gl_Position = vec4(a, 0.0, 1.0);
}`;

/*
 * For each pixel on screen, find which pixel of the photograph lands there once
 * the near things have moved: a few rounds of "where would I have come from".
 * Converges in 4 or 5 steps for shifts this small, and avoids the doubled edges
 * of a single lookup.
 */
const FRAGMENT = `
precision mediump float;
uniform sampler2D uImage;
uniform sampler2D uDepth;
uniform vec4 uRect;   // where the photograph is drawn, in canvas fractions: x, y, width, height
uniform vec2 uShift;  // the lean, in photograph fractions, for depth 1 against the focus
uniform float uFocus;
varying vec2 vUv;
void main() {
    vec2 uv = (vUv - uRect.xy) / uRect.zw;
    vec2 p = uv;
    for (int i = 0; i < 5; i++) {
        float d = texture2D(uDepth, clamp(p, 0.0, 1.0)).r;
        p = uv - uShift * (d - uFocus);
    }
    gl_FragColor = texture2D(uImage, clamp(p, 0.0, 1.0));
}`;

/** @param {HTMLElement} hero */
export function initDepth(hero) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (navigator.connection?.saveData) return;
    if (typeof window.heroScene !== 'function') return;

    const scenes = { night: hero.querySelector('.hero__scene--night'), day: hero.querySelector('.hero__scene--day') };
    /** @type {Record<string, ReturnType<typeof createView> | null>} */
    let views = { night: null, day: null };
    const fading = { night: 0, day: 0 }; // keep drawing the scene going out until its crossfade ends
    const near = createNear(hero);
    let onScreen = true;
    let frame = 0;
    let last = 0;
    let clock = Math.random() * 50;
    const lean = { x: 0, y: 0 };

    const viewFor = (time) => {
        if (!views[time]) views[time] = createView(scenes[time], window.heroScene(currentTheme(), time));
        return views[time];
    };

    const tick = (t) => {
        frame = requestAnimationFrame(tick);
        const dt = Math.min((t - last) / 1000, 0.05);
        last = t;
        clock += dt;
        const want = look(clock);
        const k = 1 - Math.exp(-dt * FOLLOW);
        lean.x += (want.x - lean.x) * k;
        lean.y += (want.y - lean.y) * k;
        // scrolling away dollies the camera up: near things rise past far ones
        const dolly = Math.min(1, scrollY / Math.max(innerHeight, 1)) * 1.4;
        const time = currentTime();
        for (const name of ['night', 'day']) {
            if (name === time || t < fading[name]) views[name]?.draw(lean.x, lean.y + dolly);
        }
        near?.draw(dt, lean.x, lean.y + dolly, time);
    };

    const start = () => {
        if (frame || document.hidden || !onScreen) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
    };
    const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
    };

    new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        onScreen ? start() : stop();
    }).observe(hero);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    document.addEventListener(TIME_EVENT, (event) => {
        const other = event.detail.time === 'day' ? 'night' : 'day';
        fading[other] = performance.now() + 2600; // --time-shift and a little
        viewFor(event.detail.time);
    });
    // Another world, other pictures: start again from the new theme's.
    document.addEventListener(THEME_EVENT, () => {
        for (const view of Object.values(views)) view?.dispose();
        views = { night: null, day: null };
        viewFor(currentTime());
    });

    viewFor(currentTime());
    start();
}

/* ---------- One scene's photograph in depth ---------- */

/**
 * @param {HTMLElement} scene  the .hero__scene the CSS photograph is drawn in
 * @param {string} src         the same picture CSS chose (window.heroScene)
 */
function createView(scene, src) {
    const canvas = document.createElement('canvas');
    canvas.className = 'hero__depth';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const program = link(gl);
    if (!program) return null;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['uImage', 'uDepth', 'uRect', 'uShift', 'uFocus'].map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.uniform1i(u.uImage, 0);
    gl.uniform1i(u.uDepth, 1);
    gl.uniform1f(u.uFocus, FOCUS);

    let ready = false;
    let gone = false;
    let image = null;
    let rect = [0, 0, 1, 1];
    let size = { w: 1, h: 1 };
    let height = 1; // the scene's height, measured on resize (never per frame: that would force a layout)

    const fit = () => {
        if (!image) return;
        const w = scene.clientWidth;
        const h = scene.clientHeight;
        if (!w || !h) return;
        height = h;
        const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h)));
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        const box = cssBackgroundBox(getComputedStyle(scene), w, h, image.naturalWidth, image.naturalHeight);
        rect = [box.x / w, box.y / h, box.w / w, box.h / h];
        size = { w: box.w, h: box.h };
    };
    const observer = new ResizeObserver(fit);

    Promise.all([loadImage(src), loadImage(depthOf(src))])
        .then(([photo, depth]) => {
            if (gone) return;
            image = photo;
            texture(gl, gl.TEXTURE0, photo);
            texture(gl, gl.TEXTURE1, depth);
            scene.prepend(canvas);
            observer.observe(scene);
            fit();
            ready = true;
        })
        .catch(() => {
            /* no depth for this picture: the CSS photograph stays as it is */
        });

    let shown = false;
    return {
        draw(x, y) {
            if (!ready) return;
            const reach = LEAN * height;
            gl.uniform4fv(u.uRect, rect);
            // near things move with the lean (x right, y down), as if the eye moved the other way
            gl.uniform2f(u.uShift, (-x * reach) / size.w, (-y * reach) / size.h);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            if (!shown) {
                shown = true;
                requestAnimationFrame(() => canvas.classList.add('is-on'));
            }
        },
        dispose() {
            gone = true;
            observer.disconnect();
            canvas.remove();
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        },
    };
}

/** 'assets/img/x/name-1920.webp' -> its depth map (the wide sizes share one). */
function depthOf(src) {
    return src.replace(/-portrait\.webp$/, '-portrait-depth.webp').replace(/-(1920|2880)\.webp$/, '-depth.webp');
}

function loadImage(src) {
    const image = new Image();
    image.decoding = 'async';
    image.src = src;
    return image.decode().then(() => image);
}

function texture(gl, unit, image) {
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    // photographs are not powers of two: no mipmaps, clamp at the edges
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/**
 * Where CSS draws a background image in a box: the same sum the browser does
 * for background-size (cover, contain, lengths, percentages, auto) and
 * background-position (lengths and percentages, as computed styles give them),
 * so the canvas lands exactly on the picture it replaces.
 */
export function cssBackgroundBox(style, w, h, iw, ih) {
    const [sizeX, sizeY = 'auto'] = style.backgroundSize.split(',')[0].trim().split(/\s+/);
    let dw;
    let dh;
    if (sizeX === 'cover' || sizeX === 'contain') {
        const scale = (sizeX === 'cover' ? Math.max : Math.min)(w / iw, h / ih);
        dw = iw * scale;
        dh = ih * scale;
    } else {
        const len = (v, ref) => (v === 'auto' ? null : v.endsWith('%') ? (parseFloat(v) / 100) * ref : parseFloat(v));
        dw = len(sizeX, w);
        dh = len(sizeY, h);
        if (dw == null && dh == null) [dw, dh] = [iw, ih];
        else if (dw == null) dw = (dh * iw) / ih;
        else if (dh == null) dh = (dw * ih) / iw;
    }
    const [posX = '50%', posY = '50%'] = style.backgroundPosition.split(',')[0].trim().split(/\s+/);
    const at = (v, free) => (v.endsWith('%') ? (parseFloat(v) / 100) * free : parseFloat(v));
    return { x: at(posX, w - dw), y: at(posY, h - dh), w: dw, h: dh };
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

/* ---------- Out-of-focus specks at the front of the scene ---------- */

// Colours of what drifts close to the lens, by world and time
const SPECKS = {
    'rdr-night': ['255, 150, 60', '255, 186, 96'], // embers off the campfire
    'rdr-day': ['255, 236, 196', '255, 224, 170'], // sunlit dust
    'ghost-night': ['214, 72, 46', '255, 214, 150'], // a red maple leaf, a firefly
    'ghost-day': ['242, 196, 70', '255, 240, 210'], // ginkgo gold, pollen
};

/** A handful of large, soft specks in front of the poster, leaning the furthest. */
function createNear(hero) {
    const canvas = document.createElement('canvas');
    canvas.className = 'hero__near';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    hero.append(canvas);

    let w = 0;
    let h = 0;
    let dpr = 1;
    let specks = [];
    const sprites = new Map();
    const sprite = (rgb) => {
        if (!sprites.has(rgb)) sprites.set(rgb, bokeh(rgb));
        return sprites.get(rgb);
    };

    const spawn = (anywhere) => {
        // keep to the sides: nothing drifts across the poster's words for long
        const side = Math.random() < 0.5 ? Math.random() * 0.28 : 0.72 + Math.random() * 0.28;
        return {
            x: side * w,
            y: anywhere ? Math.random() * h : h + 60,
            vy: 6 + Math.random() * 14,
            sway: 10 + Math.random() * 20,
            phase: Math.random() * Math.PI * 2,
            size: 34 + Math.random() * 70,
            alpha: 0.16 + Math.random() * 0.22,
            depth: 0.6 + Math.random() * 0.9, // how far in front: leans this many times the scene
            kind: Math.random() < 0.7 ? 0 : 1,
        };
    };
    const fit = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = hero.clientWidth;
        h = hero.clientHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        specks = Array.from({ length: w < 700 ? 3 : 6 }, () => spawn(true));
    };
    new ResizeObserver(fit).observe(hero);
    fit();

    return {
        draw(dt, x, y, time) {
            const palette = SPECKS[`${currentTheme()}-${time}`];
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'lighter';
            const reach = LEAN * h * 2.2;
            // by day, against a bright sky, a disc reads as a smudge on the lens: keep them faint
            const light = time === 'day' ? 0.4 : 1;
            for (let i = 0; i < specks.length; i++) {
                const p = specks[i];
                p.phase += dt * 0.5;
                p.y -= p.vy * dt;
                if (p.y < -p.size) {
                    specks[i] = spawn(false);
                    continue;
                }
                const px = p.x + Math.sin(p.phase) * p.sway - x * reach * p.depth;
                const py = p.y - y * reach * p.depth * 0.6;
                ctx.globalAlpha = p.alpha * light * (0.75 + 0.25 * Math.sin(p.phase * 2.3));
                ctx.drawImage(sprite(palette[p.kind]), px - p.size / 2, py - p.size / 2, p.size, p.size);
            }
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
        },
    };
}

/** A lens's out-of-focus disc: flat in the middle, a slightly brighter rim, soft edge. */
function bokeh(rgb) {
    const size = 96;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const r = size / 2;
    const fill = g.createRadialGradient(r, r, 0, r, r, r);
    fill.addColorStop(0, `rgba(${rgb}, .55)`);
    fill.addColorStop(0.72, `rgba(${rgb}, .6)`);
    fill.addColorStop(0.86, `rgba(${rgb}, .75)`);
    fill.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = fill;
    g.fillRect(0, 0, size, size);
    return c;
}
