export const READING_TIME = 5000;

const SHAKE = [0, -7, 7, -5, 5, -2, 0].map((x) => ({
  transform: `translateX(${x}px)`,
}));

export const afterReading = <Button extends HTMLElement>(button: Button): Button => {
  button.dataset.waits = 'true';
  return button;
};

export const waitingButton = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>('[data-waits]') : null;

export function showWait(button: HTMLElement, timeLeft: number): void {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    button.animate(SHAKE, { duration: 380, easing: 'ease-out' });
  }
  if (button.classList.contains('timing')) return;
  button.style.setProperty('--elapsed', String(1 - timeLeft / READING_TIME));
  button.style.setProperty('--time-left', `${timeLeft}ms`);
  button.classList.add('timing');
}

export const endWait = (stage: HTMLElement): void =>
  stage
    .querySelectorAll('.timing')
    .forEach((button) => button.classList.remove('timing'));
