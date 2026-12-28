import { loadList, loadTour } from './api.ts';
import { element } from './dom.ts';
import { ReviewList } from './review-list.ts';
import { newRoot, showScreen } from './screen.ts';
import { createTour } from './tour.ts';

try {
  const list = await loadList();
  if (list) new ReviewList(list).start();
  else showScreen(createTour(await loadTour(0), { index: 0, list: null }));
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  const root = newRoot('problem');
  root.append(element('p', { className: 'problem', role: 'alert' }, reason));
  showScreen({ root, title: 'pullstory' });
}
