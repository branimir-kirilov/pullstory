import { createSignal, type JSX } from 'solid-js';
import { READING_TIME, type Tour } from './tour.ts';

const SHAKE = [0, -7, 7, -5, 5, -2, 0].map((x) => ({
  transform: `translateX(${x}px)`,
}));

function shake(button: HTMLElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  button.animate(SHAKE, { duration: 380, easing: 'ease-out' });
}

export type Result = 'right' | 'wrong';

export function resultOf(
  choice: number,
  answer: number,
  pick: number | null,
): Result | undefined {
  if (pick === null) return undefined;
  if (choice === answer) return 'right';
  return choice === pick ? 'wrong' : undefined;
}

interface ReadingButtonProps {
  tour: Tour;
  class: string;
  title?: string;
  disabled?: boolean;
  result?: Result;
  onClick: () => void;
  children: JSX.Element;
}

export function ReadingButton(props: ReadingButtonProps) {
  let button!: HTMLButtonElement;
  const [timeLeft, setTimeLeft] = createSignal<number | null>(null);
  const isTiming = (): boolean => timeLeft() !== null && props.tour.isReading;

  const press = (): void => {
    if (!props.tour.isReading) return props.onClick();
    shake(button);
    if (timeLeft() === null) setTimeLeft(props.tour.readingTimeLeft);
  };
  return (
    <button
      ref={button}
      type="button"
      class={`${props.class}${isTiming() ? ' timing' : ''}`}
      style={{
        '--elapsed': 1 - (timeLeft() ?? 0) / READING_TIME,
        '--time-left': `${timeLeft() ?? 0}ms`,
      }}
      title={props.title}
      disabled={props.disabled}
      data-waits
      data-result={props.result}
      onClick={press}
    >
      {props.children}
    </button>
  );
}
