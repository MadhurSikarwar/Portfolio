import { CONTACT_EMAIL } from '../config.js';
import { copyText } from '../utils/clipboard.js';
import { t, currentTheme } from './theme.js';

const STAMP_MS = 900; // let the stamp land before the mail app takes focus

/**
 * Contact form: stamps the telegram, shows a banner, then opens the visitor's
 * mail app with the message filled in. Nothing is sent to a server, so the
 * wording says "written", never "sent".
 *
 * @param {HTMLFormElement} form
 * @param {(title: string, text: string) => void} showBanner
 */
export function initTelegraph(form, showBanner) {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const name = String(data.get('name') ?? '').trim();
        const message = String(data.get('message') ?? '').trim();
        if (!name || !message) return; // `required` already shows the browser's own hint

        form.classList.remove('is-stamped');
        void form.offsetWidth; // replay the stamp on a second send
        form.classList.add('is-stamped');
        showBanner(t('Telegram written', 'Raven readied'), t('Finish sending it in your mail app', 'Let it fly from your mail app'));
        if (currentTheme() === 'got' && !reducedMotion) sendRaven(form.querySelector('[type="submit"]'));

        window.setTimeout(
            () => {
                window.location.href = buildMailto(name, message);
            },
            reducedMotion ? 0 : STAMP_MS,
        );
    });
}

/** In the winter theme a raven flies off with the message (.raven-flight in css/themes/got.css). */
function sendRaven(from) {
    const box = from.getBoundingClientRect();
    const raven = document.createElement('div');
    raven.className = 'raven-flight';
    raven.setAttribute('aria-hidden', 'true');
    raven.style.left = `${box.left + box.width / 2}px`;
    raven.style.top = `${box.top + box.height / 2}px`;
    raven.addEventListener('animationend', () => raven.remove(), { once: true });
    window.setTimeout(() => raven.remove(), 3000); // in case animations are throttled
    document.body.append(raven);
}

/**
 * Buttons marked `data-copy-email` copy the address, for visitors whose
 * browser has no mail app set up (the mailto link then does nothing).
 *
 * @param {(title: string, text: string) => void} showBanner
 */
export function initCopyButtons(showBanner) {
    document.addEventListener('click', async (event) => {
        if (!event.target.closest('[data-copy-email]')) return;
        const ok = await copyText(CONTACT_EMAIL);
        showBanner(ok ? 'Address copied' : 'Copy this address', CONTACT_EMAIL);
    });
}

export function buildMailto(name, message) {
    const subject = encodeURIComponent(`Telegram from ${name}`);
    const body = encodeURIComponent(`${message}\n\n- ${name}`);
    return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
}
