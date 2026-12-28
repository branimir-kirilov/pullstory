export const letterOf = ({ key, code }: KeyboardEvent): string =>
  (/^[a-z]$/i.test(key) ? key : code.replace(/^Key/, '')).toLowerCase();

export const isForPage = (event: KeyboardEvent): boolean =>
  !document.querySelector('dialog[open]') &&
  !(event.target instanceof HTMLTextAreaElement) &&
  !(event.metaKey || event.ctrlKey || event.altKey);

function pressHotkey(event: KeyboardEvent): void {
  const letter = letterOf(event);
  if (event.defaultPrevented || event.repeat || !isForPage(event)) return;
  if (!/^[a-z]$/.test(letter)) return;
  const control = document.querySelector<HTMLElement>(`[data-hotkey="${letter}"]`);
  if (!control) return;
  event.preventDefault();
  control.click();
}

export const listenForHotkeys = (): void =>
  document.addEventListener('keydown', pressHotkey);
