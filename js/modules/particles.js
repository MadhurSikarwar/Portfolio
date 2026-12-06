import { TIME_EVENT, currentTime } from './time-of-day.js';
import { THEME_EVENT, currentTheme } from './theme.js';
import { pointer, moving, stir } from '../utils/pointer.js';

/*
 * What is in the air, over the whole page (behind the cards, in front of the
 * scenery):
 *   Frontier:  campfire embers rising at night, dust motes drifting by day.
 *   Tsushima:  leaves on the wind, red maple at night and gold ginkgo by day,
 *              thrown about by gusts the way the game's guiding wind moves them,
 *              and fireflies (hotaru) blinking in the dark.
 * Crossing between the worlds throws one big gust through whatever is in the
 * air: wind from the left going to Tsushima, a dust front from the right
 * coming home (in step with the wipe in css/components/motion.css).
 * A moving mouse or finger pushes what is near it aside, harder the faster it
 * moves, the way a hand through smoke or a step through leaves would.
 * Each set fades in and out with the time and theme, matching the photo
 * crossfades. Over the hero everything is at full strength; further down it
 * thins out so it never competes with reading.
 *
 * Costs nothing when it can't be seen: skipped for reduced motion, paused
 * while the tab is hidden.
 */

const FADE = 1 / 1.6; // full change in ~1.6s, same as --time-shift
const MAX_DPR = 2;
const CALM = 0.5; // strength away from the hero

/**
 * @param {HTMLCanvasElement} canvas  Fixed, full-screen.
 * @param {HTMLElement} hero
 */
export function initParticles(canvas, hero) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sprites = {
        ember: glow('255, 150, 60'),
        dust: glow('255, 238, 200'),
        firefly: glow('214, 255, 130'),
        maple: [maple('#b3261a', '#6e0f0a'), maple('#cf4a1c', '#7d1a0c'), maple('#9c1c22', '#560a10')],
        ginkgo: [ginkgo('#e9b92c', '#a87412'), ginkgo('#f2cf4f', '#b8861a'), ginkgo('#d79b1d', '#8f5e0c')],
    };
    let width = 0;
    let height = 0;
    let dpr = 1;
    let embers = [];
    let dust = [];
    let leaves = [];
    let fireflies = [];
    let burst = 0; // the crossing's gust, 1 at the switch, dying away
    let burstDir = 1;
    const day = { now: currentTime() === 'day' ? 1 : 0, to: 0 };
    const island = { now: currentTheme() === 'ghost' ? 1 : 0, to: 0 };
    const near = { now: 1, to: 1 }; // 1 over the hero, CALM below
    day.to = day.now;
    island.to = island.now;
    let clock = 0;
    let frame = 0;
    let last = 0;

    const resize = () => {
        dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        const count = Math.round(Math.min(70, Math.max(24, width / 22)));
        embers = Array.from({ length: count }, () => spawnEmber(width, height, true));
        dust = Array.from({ length: Math.round(count * 0.8) }, () => spawnDust(width, height));
        leaves = Array.from({ length: Math.round(Math.min(56, Math.max(18, width / 28))) }, () => spawnLeaf(width, height, true));
        fireflies = Array.from({ length: Math.round(Math.min(30, Math.max(12, width / 50))) }, () => spawnFirefly(width, height));
    };

    const ease = (v, dt) => {
        v.now += Math.sign(v.to - v.now) * Math.min(Math.abs(v.to - v.now), dt * FADE);
    };

    const tick = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        clock += dt;
        ease(day, dt);
        ease(island, dt);
        ease(near, dt);
        burst = Math.max(0, burst - dt * 0.55);
        const wind = burst * burst * burstDir; // eased out: strong at first, then a long tail
        const hand = reach();

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        const frontier = (1 - island.now) * near.now;
        if (frontier > 0) {
            ctx.globalCompositeOperation = 'lighter';
            if (day.now < 1) drawEmbers(ctx, embers, sprites.ember, dt, width, height, (1 - day.now) * frontier, wind, hand);
            if (day.now > 0) drawDust(ctx, dust, sprites.dust, dt, width, height, day.now * frontier, wind, hand);
            ctx.globalCompositeOperation = 'source-over';
        }
        if (island.now > 0) {
            if (day.now < 1) {
                ctx.globalCompositeOperation = 'lighter';
                drawFireflies(ctx, fireflies, sprites.firefly, dt, clock, width, height, island.now * (1 - day.now) * (0.4 + 0.6 * near.now), hand);
                ctx.globalCompositeOperation = 'source-over';
            }
            // Gusts: two slow waves multiplied, so calm spells and sudden pushes both happen.
            const gust = Math.max(0, Math.sin(clock * 0.31) * Math.sin(clock * 0.83 + 1.3)) * 1.6 + 0.25 + Math.max(0, wind) * 4;
            drawLeaves(ctx, leaves, sprites, dt, width, height, Math.min(1, island.now * (near.now + burst)), gust, day.now, dpr, hand);
        }
        ctx.globalAlpha = 1;
        frame = requestAnimationFrame(tick);
    };

    const start = () => {
        if (frame || document.hidden) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
    };
    const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
    };

    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
        near.to = entry.isIntersecting ? 1 : CALM;
    }).observe(hero);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    document.addEventListener(TIME_EVENT, (event) => {
        day.to = event.detail.time === 'day' ? 1 : 0;
    });
    document.addEventListener(THEME_EVENT, (event) => {
        const ghost = event.detail.theme === 'ghost';
        island.to = ghost ? 1 : 0;
        burst = 1;
        burstDir = ghost ? 1 : -1;
        // the arriving world is already in the air, not fading in from nothing
        island.now = ghost ? Math.max(island.now, 0.6) : Math.min(island.now, 0.4);
    });

    resize();
    start();
}

/* ---------- The hand: what a moving pointer pushes aside ---------- */

/** The pointer as a push, or null while it rests or is away. Radius and force grow with its speed. */
function reach() {
    if (!moving() || pointer.x < -1000) return null;
    const s = stir();
    const r = 90 + s * 90;
    return { x: pointer.x, y: pointer.y, r, r2: r * r, force: 120 + s * 900 };
}

/** Push one particle out of the hand's way (px per second, strongest at the centre). */
function nudge(p, hand, dt) {
    const dx = p.x - hand.x;
    const dy = p.y - hand.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > hand.r2) return;
    const d = Math.sqrt(d2) || 1;
    const f = 1 - d / hand.r;
    const k = f * f * hand.force * dt;
    p.x += (dx / d) * k;
    p.y += (dy / d) * k;
}

/* ---------- Embers: rise from the bottom, sway, flicker, burn out ---------- */

function spawnEmber(w, h, anywhere = false) {
    return {
        x: Math.random() * w,
        y: anywhere ? h * (0.35 + Math.random() * 0.65) : h + 10,
        vy: 18 + Math.random() * 42, // px per second, upwards
        sway: 8 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        size: 2 + Math.random() * 4,
        life: 1,
        burn: 0.12 + Math.random() * 0.22, // life lost per second
    };
}

function drawEmbers(ctx, list, sprite, dt, w, h, strength, wind, hand) {
    for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.phase += dt * 1.6;
        p.y -= p.vy * dt;
        p.x += (Math.sin(p.phase) * p.sway + wind * 320) * dt;
        if (hand) nudge(p, hand, dt);
        if (p.x < -20) p.x += w + 40;
        p.life -= p.burn * dt;
        if (p.life <= 0 || p.y < -10) {
            list[i] = spawnEmber(w, h);
            continue;
        }
        const flicker = 0.65 + 0.35 * Math.sin(p.phase * 5);
        ctx.globalAlpha = strength * p.life * flicker;
        const s = p.size * 3;
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
    }
}

/* ---------- Dust: slow drift across sunlit air ---------- */

function spawnDust(w, h) {
    return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: 4 + Math.random() * 12,
        bob: 4 + Math.random() * 8,
        phase: Math.random() * Math.PI * 2,
        size: 1.5 + Math.random() * 3,
        alpha: 0.15 + Math.random() * 0.35,
    };
}

function drawDust(ctx, list, sprite, dt, w, h, strength, wind, hand) {
    for (const p of list) {
        p.phase += dt * 0.6;
        p.x += (p.vx + wind * 420) * dt;
        p.y += Math.sin(p.phase) * p.bob * dt;
        if (hand) nudge(p, hand, dt);
        if (p.x > w + 10) {
            p.x = -10;
            p.y = Math.random() * h;
        } else if (p.x < -10) {
            p.x = w + 10;
            p.y = Math.random() * h;
        }
        ctx.globalAlpha = strength * p.alpha * (0.7 + 0.3 * Math.sin(p.phase * 2));
        const s = p.size * 3;
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
    }
}

/* ---------- Fireflies: low, slow wandering, each blinking on its own beat ---------- */

function spawnFirefly(w, h) {
    return {
        x: Math.random() * w,
        y: h * (0.35 + Math.random() * 0.65), // they keep low, near the grass
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 0.5) * 10,
        wander: Math.random() * Math.PI * 2,
        beat: 0.35 + Math.random() * 0.5, // blinks per second
        phase: Math.random() * Math.PI * 2,
        size: 2.2 + Math.random() * 2.2,
    };
}

function drawFireflies(ctx, list, sprite, dt, clock, w, h, strength, hand) {
    for (const p of list) {
        p.wander += (Math.random() - 0.5) * dt * 3;
        p.vx += Math.cos(p.wander) * dt * 9;
        p.vy += Math.sin(p.wander) * dt * 6;
        p.vx *= 1 - dt * 0.6;
        p.vy *= 1 - dt * 0.6;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (hand) nudge(p, hand, dt);
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < h * 0.25 || p.y > h + 10) p.vy = -p.vy;
        // a slow glow up, a short hold, then dark for a while
        const pulse = Math.max(0, Math.sin(clock * p.beat * Math.PI * 2 + p.phase));
        const light = pulse * pulse * pulse;
        if (light < 0.02) continue;
        ctx.globalAlpha = strength * light;
        const s = p.size * 5;
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
    }
}

/* ---------- Leaves: carried left to right, falling, tumbling end over end ---------- */

function spawnLeaf(w, h, anywhere = false) {
    const depth = Math.random(); // far leaves are small, slow and soft
    const fromSide = !anywhere && Math.random() < 0.7;
    return {
        x: anywhere ? Math.random() * w : fromSide ? -30 : Math.random() * w * 0.8,
        y: anywhere ? Math.random() * h : fromSide ? Math.random() * h * 0.8 : -30,
        depth,
        drift: 30 + depth * 70, // own sideways speed
        fall: 14 + depth * 34,
        spin: Math.random() * Math.PI * 2, // flip about the leaf's long axis
        spinRate: (1.6 + Math.random() * 3) * (Math.random() < 0.5 ? -1 : 1),
        angle: Math.random() * Math.PI * 2,
        turn: (Math.random() - 0.5) * 2.4,
        flutter: Math.random() * Math.PI * 2,
        size: 9 + depth * 15,
        kind: Math.floor(Math.random() * 3),
    };
}

function drawLeaves(ctx, list, sprites, dt, w, h, strength, gust, dayMix, dpr, hand) {
    for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const push = gust * (0.6 + p.depth * 0.8);
        p.flutter += dt * 2.2;
        p.x += (p.drift + push * 150) * dt;
        p.y += (p.fall + Math.sin(p.flutter) * 22 - push * 12) * dt;
        if (hand) {
            const before = p.x;
            nudge(p, hand, dt);
            p.spin += (p.x - before) * 0.08; // a leaf knocked aside tumbles
        }
        p.spin += p.spinRate * (1 + push) * dt;
        p.angle += p.turn * (1 + push * 0.6) * dt;
        if (p.x > w + 40 || p.y > h + 40) {
            list[i] = spawnLeaf(w, h);
            continue;
        }
        const s = p.size;
        const flip = Math.cos(p.spin); // edge-on when it nears 0
        const shade = 0.72 + 0.28 * Math.abs(flip); // the leaf darkens as it turns away
        const alpha = strength * (0.45 + p.depth * 0.55) * shade;
        const cos = Math.cos(p.angle);
        const sin = Math.sin(p.angle);
        // rotate, then squash along the leaf's own axis for the flip
        ctx.setTransform(dpr * cos * flip, dpr * sin * flip, -dpr * sin, dpr * cos, dpr * p.x, dpr * p.y);
        if (dayMix < 1) {
            ctx.globalAlpha = alpha * (1 - dayMix);
            ctx.drawImage(sprites.maple[p.kind], -s / 2, -s / 2, s, s);
        }
        if (dayMix > 0) {
            ctx.globalAlpha = alpha * dayMix;
            ctx.drawImage(sprites.ginkgo[p.kind], -s / 2, -s / 2, s, s);
        }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* ---------- Sprites, rendered once and reused with drawImage ---------- */

/** A soft glowing dot (much cheaper than canvas shadows). */
function glow(rgb) {
    const size = 32;
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = size;
    const g = sprite.getContext('2d');
    const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, `rgba(${rgb}, 1)`);
    gradient.addColorStop(0.25, `rgba(${rgb}, .8)`);
    gradient.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = gradient;
    g.fillRect(0, 0, size, size);
    return sprite;
}

function leafCanvas(draw) {
    const size = 64;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.translate(size / 2, size / 2);
    draw(g);
    return c;
}

/** Japanese maple: five pointed lobes, a stem, and veins to each tip. */
function maple(light, dark) {
    return leafCanvas((g) => {
        const lobes = 5;
        const tips = [];
        g.beginPath();
        for (let i = 0; i <= lobes; i++) {
            // lobes fan over 260 degrees, pointing away from the stem below
            const a = -Math.PI / 2 + (i - (lobes - 1) / 2) * ((Math.PI * 1.45) / (lobes - 1));
            if (i === lobes) break;
            const long = i === 2 ? 27 : i === 1 || i === 3 ? 24 : 17;
            const tip = [Math.cos(a) * long, Math.sin(a) * long];
            tips.push(tip);
            const half = 0.28;
            const notch = 7;
            const l = [Math.cos(a - half) * notch * 1.6, Math.sin(a - half) * notch * 1.6];
            const r = [Math.cos(a + half) * notch * 1.6, Math.sin(a + half) * notch * 1.6];
            if (i === 0) g.moveTo(l[0], l[1]);
            else g.lineTo(l[0], l[1]);
            g.quadraticCurveTo(Math.cos(a - 0.12) * long * 0.7, Math.sin(a - 0.12) * long * 0.7, tip[0], tip[1]);
            g.quadraticCurveTo(Math.cos(a + 0.12) * long * 0.7, Math.sin(a + 0.12) * long * 0.7, r[0], r[1]);
        }
        g.lineTo(2, 6);
        g.lineTo(-2, 6);
        g.closePath();
        const fill = g.createRadialGradient(-4, -6, 2, 0, 0, 28);
        fill.addColorStop(0, light);
        fill.addColorStop(1, dark);
        g.fillStyle = fill;
        g.fill();
        g.strokeStyle = 'rgba(40, 6, 2, .45)';
        g.lineWidth = 0.9;
        g.beginPath();
        for (const [x, y] of tips) {
            g.moveTo(0, 3);
            g.lineTo(x * 0.85, y * 0.85);
        }
        g.moveTo(0, 3);
        g.lineTo(1, 16); // stem
        g.stroke();
    });
}

/** Ginkgo: a fan with a shallow notch in its outer edge, fine parallel veins. */
function ginkgo(light, dark) {
    return leafCanvas((g) => {
        g.beginPath();
        g.moveTo(0, 14);
        g.bezierCurveTo(-6, 4, -24, -6, -25, -14);
        g.bezierCurveTo(-18, -24, -6, -25, -1, -19); // the notch
        g.lineTo(1, -19);
        g.bezierCurveTo(6, -25, 18, -24, 25, -14);
        g.bezierCurveTo(24, -6, 6, 4, 0, 14);
        g.closePath();
        const fill = g.createLinearGradient(0, 14, 0, -24);
        fill.addColorStop(0, dark);
        fill.addColorStop(1, light);
        g.fillStyle = fill;
        g.fill();
        g.save();
        g.clip();
        g.strokeStyle = 'rgba(90, 55, 5, .28)';
        g.lineWidth = 0.6;
        g.beginPath();
        for (let k = -6; k <= 6; k++) {
            g.moveTo(0, 14);
            g.lineTo(k * 4.4, -26);
        }
        g.stroke();
        g.restore();
        g.strokeStyle = 'rgba(110, 70, 10, .7)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(0, 13);
        g.lineTo(0, 27); // stem
        g.stroke();
    });
}
