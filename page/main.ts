import type { StoryPayload } from '../src/types.ts';
import { cardView } from './card-view.ts';
import { element } from './dom.ts';
import { headerView } from './header-view.ts';

async function loadStory(): Promise<StoryPayload> {
  const response = await fetch('/api/story');
  if (!response.ok) throw new Error(`The story did not load (${response.status}).`);
  return (await response.json()) as StoryPayload;
}

function startStory(root: HTMLElement, payload: StoryPayload): void {
  const { cards } = payload.story;
  const bars = cards.map(() => element('i'));
  const position = element('p', { className: 'position', ariaLive: 'polite' });
  const stage = element('div', { className: 'stage' });
  const back = element('button', { type: 'button' }, 'Back');
  const next = element('button', { type: 'button' }, 'Next');
  let current = 0;

  const goTo = (index: number): void => {
    const card = cards[index];
    if (!card) return;
    current = index;
    root.dataset.card = card.type;
    bars.forEach((bar, at) => bar.classList.toggle('seen', at <= index));
    position.textContent = `${index + 1} of ${cards.length}`;
    stage.replaceChildren(cardView(card, payload));
    back.disabled = index === 0;
    next.disabled = index === cards.length - 1;
  };

  back.addEventListener('click', () => goTo(current - 1));
  next.addEventListener('click', () => goTo(current + 1));
  document.addEventListener('keydown', ({ key }) => {
    if (key === 'ArrowLeft') goTo(current - 1);
    if (key === 'ArrowRight') goTo(current + 1);
  });

  document.title = `PR ${payload.pullRequest.number} as a story`;
  root.replaceChildren(
    element('div', { className: 'bars', ariaHidden: 'true' }, ...bars),
    headerView(payload.pullRequest),
    position,
    stage,
    element('nav', {}, back, next),
  );
  goTo(0);
}

const root = document.querySelector<HTMLElement>('#story');
if (!root) throw new Error('The page has no #story element.');

try {
  startStory(root, await loadStory());
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  root.replaceChildren(element('p', { className: 'problem', role: 'alert' }, reason));
}
