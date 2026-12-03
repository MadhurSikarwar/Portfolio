import { TIME_EVENT, currentTime } from './time-of-day.js';
import { THEME_EVENT, currentTheme } from './theme.js';

/*
 * Ambient particles over the hero scenery: campfire embers rising at night,
 * dust motes drifting in the sun by day. Both sets always exist; a `mix`
 * value eases between them so the change matches the photo crossfade.
 * In the surprise theme (js/modules/theme.js) snow falls instead, day and night.
 *
 * Costs nothing when it can't be seen: skipped entirely for reduced motion,
 * paused when the hero is off screen or the tab is hidden.
 */

const MIX_SPEED = 1 / 1.6; // full change in ~1.6s, same as --time-shift
const MAX_DPR = 2;

/** @param {HTMLCanvasElement} canvas */
export function initParticles(canvas) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sprites = { ember: makeSprite('255, 150, 60'), dust: makeSprite('255, 238, 200'), snow: makeSprite('240, 246, 255') };
    let width = 0;
    let height = 0;
    let embers = [];
    let dust = [];
    let snow = [];
    let mix = currentTime() === 'day' ? 1 : 0; // 0 = night, 1 = day
    let target = mix;
    let winter = currentTheme() === 'got' ? 1 : 0; // 0 = frontier, 1 = snow
    let winterTarget = winter;
    let onScreen = true;
    let frame = 0;
    let last = 0;

    const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.round(Math.min(70, Math.max(24, width / 22)));
        embers = Array.from({ length: count }, () => spawnEmber(width, height, true));
        dust = Array.from({ length: Math.round(count * 0.8) }, () => spawnDust(width, height));
        snow = Array.from({ length: Math.round(count * 2.2) }, () => spawnSnow(width, height, true));
    };

    const tick = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05); // seconds, clamped after tab switches
        last = now;
        mix += Math.sign(target - mix) * Math.min(Math.abs(target - mix), dt * MIX_SPEED);
        winter += Math.sign(winterTarget - winter) * Math.min(Math.abs(winterTarget - winter), dt * MIX_SPEED);

        ctx.clearRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'lighter';
        const frontier = 1 - winter;
        if (frontier > 0 && mix < 1) drawEmbers(ctx, embers, sprites.ember, dt, width, height, (1 - mix) * frontier);
        if (frontier > 0 && mix > 0) drawDust(ctx, dust, sprites.dust, dt, width, height, mix * frontier);
        if (winter > 0) {
            ctx.globalCompositeOperation = 'source-over'; // white flakes must show against a bright sky too
            drawSnow(ctx, snow, sprites.snow, dt, width, height, winter);
        }
        ctx.globalAlpha = 1;

        frame = requestAnimationFrame(tick);
    };

    const start = () => {
        if (frame || !onScreen || document.hidden) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
    };
    const stop = () => {
        cancelAnimationFrame(frame);
        frame = 0;
    };

    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        onScreen ? start() : stop();
    }).observe(canvas);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    document.addEventListener(TIME_EVENT, (event) => {
        target = event.detail.time === 'day' ? 1 : 0;
    });
    document.addEventListener(THEME_EVENT, (event) => {
        winterTarget = event.detail.theme === 'got' ? 1 : 0;
    });

    resize();
    start();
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

function drawEmbers(ctx, list, sprite, dt, w, h, strength) {
    for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.phase += dt * 1.6;
        p.y -= p.vy * dt;
        p.x += Math.sin(p.phase) * p.sway * dt;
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

function drawDust(ctx, list, sprite, dt, w, h, strength) {
    for (const p of list) {
        p.phase += dt * 0.6;
        p.x += p.vx * dt;
        p.y += Math.sin(p.phase) * p.bob * dt;
        if (p.x > w + 10) {
            p.x = -10;
            p.y = Math.random() * h;
        }
        ctx.globalAlpha = strength * p.alpha * (0.7 + 0.3 * Math.sin(p.phase * 2));
        const s = p.size * 3;
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
    }
}

/* ---------- Snow: falls, drifts with the wind, sways ---------- */

function spawnSnow(w, h, anywhere = false) {
    const depth = Math.random(); // far flakes are small, slow and faint
    return {
        x: Math.random() * (w + 80) - 40,
        y: anywhere ? Math.random() * h : -10,
        vy: 22 + depth * 60,
        vx: 6 + depth * 18,
        sway: 6 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        size: 0.8 + depth * 2.6,
        alpha: 0.35 + depth * 0.6,
    };
}

function drawSnow(ctx, list, sprite, dt, w, h, strength) {
    for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.phase += dt * 1.1;
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(p.phase) * p.sway) * dt;
        if (p.y > h + 10 || p.x > w + 40) {
            list[i] = spawnSnow(w, h);
            continue;
        }
        ctx.globalAlpha = strength * p.alpha;
        const s = p.size * 3;
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
    }
}

/** A soft glowing dot, rendered once and reused with drawImage (much cheaper than shadows). */
function makeSprite(rgb) {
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
