import { For } from 'solid-js';

export const Skeleton = (props: { width: string }) => (
  <span class="skeleton" aria-hidden="true" style={{ width: props.width }}>
    {'\u00a0'}
  </span>
);

const PART_WIDTHS = ['58%', '44%', '66%', '50%'];

export const PartsSkeleton = () => (
  <ol class="parts" aria-hidden="true">
    <For each={PART_WIDTHS}>
      {(width) => (
        <li class="coming">
          <Skeleton width="20px" />
          <Skeleton width={width} />
        </li>
      )}
    </For>
  </ol>
);
