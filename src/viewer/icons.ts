const ICONS = {
  back: '<path d="M19 12H5m6-7-7 7 7 7"/>',
  next: '<path d="M5 12h14m-6-7 7 7-7 7"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  pause: '<path d="M8.5 6v12M15.5 6v12" stroke-width="3.4"/>',
  code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  again: '<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5"/>',
  warning: '<path d="M12 5v8.5M12 18.4v.2" stroke-width="3.4"/>',
};

/** Shows a symbol on a button. Its label is read aloud and appears on hover. */
export function setIcon(button: HTMLElement, icon: keyof typeof ICONS, label: string) {
  button.setAttribute("aria-label", label);
  button.dataset.icon = icon;
  button.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[icon]}</svg>`;
}
