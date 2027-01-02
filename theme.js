(() => {
  // Run before the stylesheet loads so a dark page never flashes cream.
  const root = document.documentElement;
  const key = 'anannya-theme';
  function readTheme() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  const initial = readTheme();
  root.dataset.theme = initial === 'dark' ? 'dark' : 'light';

  document.addEventListener('DOMContentLoaded', () => {
    const lamp = document.createElement('button');
    lamp.type = 'button';
    lamp.className = 'lamp';
    lamp.innerHTML = `
      <svg viewBox="0 0 48 60" aria-hidden="true" fill="none" stroke="currentColor"
           stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
        <g class="pendant">
          <path d="M22 -3V13"/>
          <rect x="18" y="12" width="8" height="6" rx="2" fill="currentColor"/>
          <svg y="29" width="48" height="68" overflow="hidden">
            <g class="lamp-cord">
              <path d="M33 -40V21"/>
              <circle cx="33" cy="22" r="2.6" fill="currentColor"/>
            </g>
          </svg>
          <circle class="lamp-bulb" cx="22" cy="30" r="5.5"/>
          <path class="lamp-shade" d="M6 30Q10 26 11.5 21Q13 15.5 22 15.5Q31 15.5 32.5 21Q34 26 38 30Z"/>
          <path class="rays" d="M22 40v4m-7-6-2.5 3M10 35l-3 1.5m21 2 1 1.5"/>
        </g>
      </svg>`;
    document.querySelector('.masthead').append(lamp);

    function showTheme(theme) {
      const dark = theme === 'dark';
      root.dataset.theme = dark ? 'dark' : 'light';
      const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
      lamp.setAttribute('aria-label', label);
      lamp.title = label + ' (click or pull)';
    }
    showTheme(root.dataset.theme);
    window.addEventListener('storage', event => {
      if (event.key === key || event.key === null) showTheme(readTheme());
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) showTheme(readTheme() || root.dataset.theme);
    });

    const cord = lamp.querySelector('.lamp-cord');
    const pendant = lamp.querySelector('.pendant');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let startY, pointer, pull = 0;
    function toggle() {
      showTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* Storage is optional. */ }
      if (reducedMotion.matches || !pendant.animate) return;
      pendant.animate([0, 7, -4, 2, 0].map(angle => ({
        transform: 'rotate(' + angle + 'deg)'
      })), { duration: 620, easing: 'ease-out' });
      cord.animate([Math.max(13, pull), -3, 2, 0].map(distance => ({
        transform: 'translateY(' + distance + 'px)'
      })), { duration: 380, easing: 'ease-out' });
    }

    lamp.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      pointer = event.pointerId;
      startY = event.clientY;
      pull = 0;
      lamp.setPointerCapture(pointer);
    });
    lamp.addEventListener('pointermove', event => {
      if (event.pointerId !== pointer) return;
      pull = Math.min(38, Math.max(0, (event.clientY - startY) * .75));
      cord.style.transform = 'translateY(' + pull + 'px)';
    });
    lamp.addEventListener('lostpointercapture', event => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      cord.style.removeProperty('transform');
    });
    // A touch drag can end without a click. Handle the pull on release,
    // and let ordinary clicks and keyboard activation use the native button.
    lamp.addEventListener('pointerup', event => {
      if (pointer === event.pointerId && pull >= 6) toggle();
    });
    lamp.addEventListener('click', event => {
      if (event.detail === 0 || pull < 6) toggle();
    });
  });
})();
