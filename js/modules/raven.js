/*
 * The winter theme's raven, drawn on a canvas so it can really fly: two jointed
 * wings whose tips lag behind the wrists, a faster beat at take-off than in
 * cruise, a body that leans into its curved path, and a size and colour that
 * fade into the sky with distance.
 *
 * It sits on the message scroll (js/modules/telegraph.js) until a draft is made,
 * then takes wing. It is a drawn silhouette, not footage.
 */

const INK = [11, 13, 17];
const HAZE = [112, 126, 144]; // what a black bird turns into against a far winter sky
const CROUCH_S = 0.22;
const FLIGHT_S = 2.5;
const RETURN_MS = 7000;
const BIRD = 0.52; // drawing units to CSS pixels at arm's length
const PERCH_DROP = 44 * BIRD; // bird's middle above the canvas foot: legs plus the hanging tail

/**
 * @param {HTMLCanvasElement} perch  Small canvas holding the resting bird.
 * @returns {{ launch: () => void }}
 */
export function initRaven(perch) {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let flying = false;

    drawPerch(perch);

    return {
        launch() {
            if (flying || reducedMotion.matches) return;
            flying = true;
            fly(perch, () => {
                window.setTimeout(() => {
                    perch.classList.remove('is-away');
                    flying = false;
                }, RETURN_MS);
            });
            perch.classList.add('is-away');
        },
    };
}

function drawPerch(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = canvas; // the attribute size is the CSS size
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    // Feet a little above the canvas foot; the tail hangs below them, over the edge.
    ctx.translate(width * 0.54, height - PERCH_DROP);
    ctx.scale(BIRD, BIRD);
    resting(ctx);
}

function fly(perch, done) {
    const sky = document.createElement('canvas');
    sky.className = 'raven-sky';
    sky.setAttribute('aria-hidden', 'true');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    sky.width = W * dpr;
    sky.height = H * dpr;
    sky.style.width = `${W}px`;
    sky.style.height = `${H}px`;
    const ctx = sky.getContext('2d');
    if (!ctx) return done();
    document.body.append(sky);

    const box = perch.getBoundingClientRect();
    const from = { x: box.left + box.width * 0.54, y: box.bottom - PERCH_DROP };
    // Head for the side of the screen with more open sky.
    const side = from.x < W * 0.55 ? 1 : -1;
    const path = [
        from,
        { x: from.x + side * W * 0.2, y: from.y - H * 0.04 },
        { x: from.x + side * W * 0.04, y: Math.max(H * 0.06, from.y - H * 0.5) },
        { x: clamp(from.x + side * W * 0.34, W * 0.06, W * 0.94), y: Math.max(H * 0.07, from.y - H * 0.58) },
    ];

    let start = 0;
    let phase = 0;
    let last = 0;
    let frame = 0;

    const stop = () => {
        cancelAnimationFrame(frame);
        clearTimeout(safety);
        document.removeEventListener('keydown', onKey);
        sky.remove();
        done();
    };
    const onKey = (event) => event.key === 'Escape' && stop();
    document.addEventListener('keydown', onKey);
    const safety = window.setTimeout(stop, (CROUCH_S + FLIGHT_S) * 1000 + 600); // if frames are throttled

    const tick = (now) => {
        start ||= now;
        last ||= now;
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        const t = (now - start) / 1000;
        const p = clamp((t - CROUCH_S) / FLIGHT_S, 0, 1);

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);

        if (t < CROUCH_S) {
            // Gather: the bird sinks on its legs before it springs.
            const k = Math.sin((t / CROUCH_S) * Math.PI * 0.5);
            ctx.translate(from.x, from.y + 5 * k);
            ctx.scale(BIRD * side * (1 + 0.04 * k), BIRD * (1 - 0.12 * k));
            resting(ctx);
        } else {
            // Slow off the mark, then steady: weight first, speed after.
            const s = p < 0.3 ? (p * p) / 0.51 : 0.1765 + (p - 0.3) * 1.1765;
            const here = bezier(path, s);
            const ahead = bezier(path, Math.min(1, s + 0.02));
            const behind = bezier(path, Math.max(0, s - 0.02));
            const dx = ahead.x - behind.x;
            const dy = ahead.y - behind.y;
            const facing = dx >= 0 ? 1 : -1;
            const pitch = clamp(Math.atan2(dy, Math.abs(dx) + 1e-3), -0.65, 0.35);

            // Hard beats to get airborne, easing to a cruise with short glides.
            const effort = 1 - smooth(clamp((p - 0.15) / 0.5, 0, 1));
            const glide = smooth(clamp(Math.sin(p * 17) * 2 - 1, 0, 1)) * smooth(clamp((p - 0.5) / 0.2, 0, 1));
            phase += dt * Math.PI * 2 * (2.7 + 1.7 * effort) * (1 - 0.85 * glide);
            const amplitude = (0.72 + 0.28 * effort) * (1 - glide) + 0.12;

            const distance = 1 + 7 * Math.pow(s, 1.7);
            const size = BIRD / distance;
            const haze = smooth(clamp((s - 0.35) / 0.65, 0, 1));
            const lift = Math.cos(phase) * 5 * amplitude * size; // the body rises on each downstroke

            ctx.globalAlpha = 1 - smooth(clamp((p - 0.78) / 0.22, 0, 1));
            ctx.translate(here.x, here.y + lift);
            ctx.scale(size * facing, size);
            ctx.rotate(pitch);
            flying(ctx, phase, amplitude, mix(INK, HAZE, haze), smooth(clamp(p / 0.12, 0, 1)));
            ctx.globalAlpha = 1;
        }

        if (p >= 1) return stop();
        frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
}

/* ---------- The bird, facing right, origin at the middle of its body ---------- */

/** In flight. `spread` goes 0 to 1 as the wings open after the leap. */
function flying(ctx, phase, amplitude, colour, spread) {
    const wrist = Math.sin(phase) * amplitude + 0.08;
    const tip = Math.sin(phase - 0.75) * amplitude + 0.08; // feathers trail the arm
    const rising = Math.cos(phase) > 0; // wings half fold on the way up
    const reach = (rising ? 0.8 : 1) * (0.45 + 0.55 * spread);

    // far wing first, a shade lighter, so the two read as separate
    wing(ctx, wrist * 0.9, tip * 0.9, reach * 0.9, lighten(colour, 16), -7, -5);
    ctx.fillStyle = rgb(colour);
    body(ctx);
    wing(ctx, wrist, tip, reach, colour, 6, -3);
}

function wing(ctx, wrist, tip, reach, colour, ox, oy) {
    const flat = (w) => 1 - Math.min(1, Math.abs(w)); // keeps some chord when level
    const y = (base, w, edge) => oy - base * w + edge * flat(w);
    ctx.fillStyle = rgb(colour);
    ctx.beginPath();
    ctx.moveTo(ox + 16, oy);
    // leading edge out to the wrist, then to the tip
    ctx.quadraticCurveTo(ox + 16, y(34, wrist, -6), ox + 2, y(52, wrist, -7));
    ctx.quadraticCurveTo(ox - 8 * reach, y(82 * reach, tip, -5), ox - 30 * reach, y(104 * reach, tip, -2));
    // splayed primaries
    const feathers = [
        [-26, 90], [-42, 94], [-35, 77], [-52, 78], [-42, 62], [-57, 58], [-45, 45],
    ];
    for (const [x, h] of feathers) ctx.lineTo(ox + x * (0.55 + 0.45 * reach), y(h * reach, tip, 7));
    // scalloped trailing edge back to the body
    ctx.quadraticCurveTo(ox - 44, y(26, wrist, 15), ox - 31, y(18, wrist, 13));
    ctx.quadraticCurveTo(ox - 31, y(5, wrist, 12), ox - 20, oy + 5);
    ctx.closePath();
    ctx.fill();
}

function body(ctx) {
    ctx.beginPath();
    // wedge tail
    ctx.moveTo(-30, -4);
    ctx.lineTo(-72, 0);
    ctx.lineTo(-80, 9);
    ctx.lineTo(-66, 16);
    ctx.lineTo(-30, 11);
    // belly, chest, throat
    ctx.bezierCurveTo(-8, 20, 24, 15, 36, 1);
    // under the head and out along the heavy beak
    ctx.quadraticCurveTo(44, -3, 52, -5);
    ctx.quadraticCurveTo(62, -6, 70, -6);
    ctx.quadraticCurveTo(62, -16, 49, -16);
    // crown and back
    ctx.bezierCurveTo(42, -25, 27, -22, 22, -13);
    ctx.bezierCurveTo(4, -15, -18, -12, -30, -4);
    ctx.fill();
}

/** Standing, wings folded, feet at y = 30. */
function resting(ctx) {
    ctx.strokeStyle = '#17191e';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const x of [-6, 8]) {
        ctx.moveTo(x, 8);
        ctx.lineTo(x + 3, 28);
        ctx.lineTo(x + 12, 30);
        ctx.moveTo(x + 3, 28);
        ctx.lineTo(x - 5, 30);
    }
    ctx.stroke();

    ctx.save();
    ctx.rotate(-0.42); // chest up
    ctx.fillStyle = rgb(INK);
    body(ctx);
    // folded wing over the flank
    ctx.fillStyle = '#171b22';
    ctx.beginPath();
    ctx.moveTo(22, -8);
    ctx.bezierCurveTo(8, -17, -26, -10, -76, 7);
    ctx.lineTo(-60, 8);
    ctx.bezierCurveTo(-30, 12, 8, 13, 22, -8);
    ctx.fill();
    // light from the upper left catches crown and shoulder
    ctx.strokeStyle = 'rgba(190, 205, 224, .4)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(47, -17);
    ctx.bezierCurveTo(41, -23, 28, -21, 22, -13);
    ctx.bezierCurveTo(8, -15, -14, -12, -36, -4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 230, 242, .85)';
    ctx.beginPath();
    ctx.arc(39, -13, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

/* ---------- Maths ---------- */

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (v) => v * v * (3 - 2 * v);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const lighten = (c, by) => c.map((v) => Math.min(255, v + by));
const rgb = (c) => `rgb(${c.map(Math.round).join(',')})`;

function bezier([a, b, c, d], t) {
    const u = 1 - t;
    const at = (k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
    return { x: at('x'), y: at('y') };
}
