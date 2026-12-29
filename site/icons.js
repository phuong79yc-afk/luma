/* Crisp Duotone SVG Icon Pack for Luma Web */
(function () {
  const S = (body, size = 16) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.2em;flex-shrink:0;" aria-hidden="true">${body}</svg>`;

  const LOGO = `<svg width="22" height="22" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 38c0-13 10-21 22-21s22 8 22 21c0 8-7 13-22 13S10 46 10 38z" fill="#fffdf9" stroke="#1b1d33" stroke-width="4.5" stroke-linejoin="round"/><circle cx="24" cy="35" r="3.2" fill="#1b1d33"/><circle cx="40" cy="35" r="3.2" fill="#1b1d33"/><ellipse cx="18" cy="40" rx="4" ry="2.4" fill="#f4a6c8"/><ellipse cx="46" cy="40" rx="4" ry="2.4" fill="#f4a6c8"/><path d="M27.5 40.5c2 2.4 7 2.4 9 0" fill="none" stroke="#1b1d33" stroke-width="3.6" stroke-linecap="round"/></svg>`;

  const ICONS = {
    mic: '<rect x="9" y="2" width="6" height="11" rx="3" fill="currentColor" fill-opacity=".18"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="3" fill="currentColor" fill-opacity=".18"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="3" fill="currentColor" fill-opacity=".18"/><path d="M8 11V7a4 4 0 0 1 7.6-1.6"/>',
    eye: '<path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z" fill="currentColor" fill-opacity=".14"/><circle cx="12" cy="12" r="3"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" fill="currentColor" fill-opacity=".14"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" fill="currentColor" fill-opacity=".14"/>',
    gear: '<circle cx="12" cy="12" r="3" fill="currentColor" fill-opacity=".2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="currentColor" fill-opacity=".2"/>',
    shop: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" fill="currentColor" fill-opacity=".16"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" fill="currentColor" fill-opacity=".18"/><path d="m9 12 2 2 4-4"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3" fill="currentColor" fill-opacity=".22"/><circle cx="18" cy="16" r="3" fill="currentColor" fill-opacity=".22"/>',
    brain: '<path d="M9.5 2a3.5 3.5 0 0 0-3.2 4.9A3.5 3.5 0 0 0 4 10.2a3.5 3.5 0 0 0 1.5 6.4A3.5 3.5 0 0 0 12 19V4.5A2.5 2.5 0 0 0 9.5 2Z" fill="currentColor" fill-opacity=".18"/><path d="M14.5 2a3.5 3.5 0 0 1 3.2 4.9 3.5 3.5 0 0 1 2.3 3.3 3.5 3.5 0 0 1-1.5 6.4A3.5 3.5 0 0 1 12 19V4.5A2.5 2.5 0 0 1 14.5 2Z" fill="currentColor" fill-opacity=".12"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" fill="currentColor" fill-opacity=".16"/>',
    coin: '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity=".2"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1" fill="currentColor" fill-opacity=".2"/><path d="M12 8v13M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" fill="currentColor" fill-opacity=".16"/><path d="M13 5v2M13 17v2M13 11v2"/>',
    crown: '<path d="m2 18 2-11 5 4 3-7 3 7 5-4 2 11Z" fill="currentColor" fill-opacity=".2"/>',
    pin: '<path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6a1 1 0 0 1 1-1h1V3H7v2h1a1 1 0 0 1 1 1Z" fill="currentColor" fill-opacity=".18"/>',
    ghost: '<path d="M9 10h.01M15 10h.01M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8Z" fill="currentColor" fill-opacity=".16"/>',
    signal: '<path d="M2 20h.01M7 20v-4M12 20v-8M17 20V8M22 20V4"/>',
    pickaxe: '<path d="M14.5 5.5 18.5 9.5M3 21l9-9M12 4a9 9 0 0 1 8 8"/>',
    flame: '<path d="M12 2c.5 4.5-3 6.5-3 10a5 5 0 0 0 10 0c0-3-2-5.5-4-7 .2 2-1 3-2 3 0-2-.5-4-1-6Z" fill="currentColor" fill-opacity=".2"/>',
    spark: '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" fill="currentColor" fill-opacity=".22"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" fill="currentColor" fill-opacity=".18"/>',
    mask: '<path d="M2 10c0-2 3-4 10-4s10 2 10 4c0 4-3 8-6 8-2 0-3-2-4-2s-2 2-4 2c-3 0-6-4-6-8Z" fill="currentColor" fill-opacity=".16"/><circle cx="8.5" cy="11.5" r="1.2"/><circle cx="15.5" cy="11.5" r="1.2"/>',
    scroll: '<path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4" fill="currentColor" fill-opacity=".14"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/>',
    bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z" fill="currentColor" fill-opacity=".2"/>',
  };

  window.bcIcon = (name, size = 16) => (ICONS[name] ? S(ICONS[name], size) : '');

  function hydrate() {
    document.querySelectorAll('.brand-mark').forEach((el) => { el.innerHTML = LOGO; });
    document.querySelectorAll('[data-ico]').forEach((el) => {
      const name = el.getAttribute('data-ico');
      const sz = Number(el.getAttribute('data-sz') || 16);
      if (ICONS[name]) el.innerHTML = S(ICONS[name], sz);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hydrate);
  else hydrate();
})();
