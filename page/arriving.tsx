import type { JSX } from 'solid-js';

interface ArrivingProps {
  order: number | null;
  children: JSX.Element;
}

export const Arriving = (props: ArrivingProps) => (
  <div
    classList={{ arriving: props.order !== null }}
    style={{ '--order': props.order ?? 0 }}
  >
    {props.children}
  </div>
);
