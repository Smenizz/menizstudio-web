const languages = ['tr', 'en'];
const key = 'meniz-language';
const buttons = [...document.querySelectorAll('[data-language]')];
const translatedText = [...document.querySelectorAll('[data-en]')].map(element => ({
  element,
  tr: element.textContent,
  en: element.dataset.en,
}));
const translatedLabels = [...document.querySelectorAll('[data-en-label]')].map(element => ({
  element,
  tr: element.getAttribute('aria-label'),
  en: element.dataset.enLabel,
}));

const translatedImages = [...document.querySelectorAll('img[data-en-src], img[data-en-alt]')].map(element => ({
  element,
  tr: { src: element.getAttribute('src'), alt: element.getAttribute('alt') },
  en: { src: element.dataset.enSrc ?? element.getAttribute('src'), alt: element.dataset.enAlt ?? element.getAttribute('alt') },
}));

function readLanguage() {
  const requested = new URLSearchParams(location.search).get('lang');
  if (languages.includes(requested)) return requested;

  try {
    const saved = localStorage.getItem(key);
    if (languages.includes(saved)) return saved;
  } catch {
    // The URL and buttons can still set the language when storage is blocked.
  }

  return 'tr';
}

function setLanguage(language) {
  document.documentElement.lang = language;
  for (const entry of translatedText) {
    entry.element.textContent = entry[language];
  }
  for (const entry of translatedLabels) {
    entry.element.setAttribute('aria-label', entry[language]);
  }
  for (const entry of translatedImages) {
    const { src, alt } = entry[language];
    if (entry.element.getAttribute('src') !== src) entry.element.src = src;
    entry.element.alt = alt;
    entry.element.closest('[data-gallery-image]')?.setAttribute('href', src);
  }
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }
}

function syncLinks(language) {
  for (const link of document.querySelectorAll('a[href^="/"]')) {
    const url = new URL(link.href);
    if (url.pathname === '/privacy/' || link.hasAttribute('data-gallery-image')) continue;
    if (language === 'en') {
      url.searchParams.set('lang', language);
    } else {
      url.searchParams.delete('lang');
    }
    link.href = url.pathname + url.search + url.hash;
  }
}

function applyLanguage(language) {
  setLanguage(language);
  syncLinks(language);
  document.dispatchEvent(new Event('meniz:languagechange'));
}

applyLanguage(readLanguage());
for (const button of buttons) {
  button.addEventListener('click', () => {
    const language = button.dataset.language;
    applyLanguage(language);

    const url = new URL(location.href);
    url.searchParams.set('lang', language);
    history.replaceState(null, '', url);
    try {
      localStorage.setItem(key, language);
    } catch {
      // Navigation carries the language through the link when storage is blocked.
    }
  });
}
document.querySelector('.language').hidden = false;

const gallery = document.querySelector('[data-gallery]');
const viewer = document.querySelector('.gallery-viewer');

if (gallery && typeof viewer?.showModal === 'function') {
  const frames = [...gallery.querySelectorAll('[data-gallery-image]')];
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('#gallery-viewer-caption');
  const position = viewer.querySelector('[data-gallery-position]');
  let active = 0;

  function showFrame(index) {
    active = (index + frames.length) % frames.length;
    image.src = frames[active].href;
    caption.textContent = frames[active].nextElementSibling.textContent;
    position.textContent = `${active + 1} / ${frames.length}`;
  }

  for (const [index, frame] of frames.entries()) {
    frame.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      showFrame(index);
      viewer.showModal();
    });
  }

  viewer.querySelector('[data-gallery-prev]').addEventListener('click', () => showFrame(active - 1));
  viewer.querySelector('[data-gallery-next]').addEventListener('click', () => showFrame(active + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showFrame(active - 1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      showFrame(active + 1);
    }
  });
}
