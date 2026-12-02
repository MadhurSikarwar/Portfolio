import { CONTACT_EMAIL } from '../config.js';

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
        showBanner('Telegram written', 'Finish sending it in your mail app');

        window.setTimeout(
            () => {
                window.location.href = buildMailto(name, message);
            },
            reducedMotion ? 0 : STAMP_MS,
        );
    });
}

export function buildMailto(name, message) {
    const subject = encodeURIComponent(`Telegram from ${name}`);
    const body = encodeURIComponent(`${message}\n\n- ${name}`);
    return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
}
