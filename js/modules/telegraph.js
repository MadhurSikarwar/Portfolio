import { CONTACT_EMAIL } from '../config.js';
import { copyText } from '../utils/clipboard.js';
import { t, currentTheme } from './theme.js';

const STAMP_MS = 900; // let the stamp land (and the raven leap) before the mail app takes focus

/**
 * Contact form. There is no server behind it: it opens a draft in the visitor's
 * mail app. So nothing here ever says "sent": the form says what will happen
 * before the button is pressed, and afterwards offers the same text to copy in
 * case no mail app opened.
 *
 * @param {HTMLFormElement} form
 * @param {(title: string, text: string) => void} showBanner
 * @param {{ launch: () => void }} raven
 */
export function initTelegraph(form, showBanner, raven) {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const after = form.querySelector('[data-telegram="after"]');
    const copyDraft = form.querySelector('[data-telegram="copy"]');
    let draft = '';
    let pending = 0;

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const name = String(data.get('name') ?? '').trim();
        const message = String(data.get('message') ?? '').trim();
        if (!name || !message) return; // `required` already shows the browser's own hint

        draft = `To: ${CONTACT_EMAIL}\nSubject: ${subjectFor(name)}\n\n${bodyFor(name, message)}`;
        form.classList.remove('is-stamped');
        void form.offsetWidth; // replay the stamp on a second draft
        form.classList.add('is-stamped');
        after.hidden = false;
        copyDraft.textContent = 'Copy the whole message';
        showBanner(t('Draft ready', 'Scroll sealed'), t('Not sent yet: finish it in your mail app', 'Not sent yet: dispatch it from your mail app'));
        if (currentTheme() === 'got') raven.launch();

        clearTimeout(pending);
        pending = window.setTimeout(
            () => {
                window.location.href = buildMailto(name, message);
            },
            reducedMotion.matches ? 0 : STAMP_MS,
        );
    });

    // Editing after a draft means the stamp no longer describes what is on the page.
    form.addEventListener('input', () => form.classList.remove('is-stamped'));

    copyDraft.addEventListener('click', async () => {
        const ok = await copyText(draft);
        copyDraft.textContent = ok ? 'Message copied' : 'Copy failed: select the text above instead';
    });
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

const subjectFor = (name) => `${t('Telegram', 'Raven')} from ${name}`;
const bodyFor = (name, message) => `${message}\n\n- ${name}`;

export function buildMailto(name, message) {
    const subject = encodeURIComponent(subjectFor(name));
    const body = encodeURIComponent(bodyFor(name, message));
    return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
}
