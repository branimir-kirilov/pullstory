import type { JSX } from 'solid-js';
import { Icon, type IconName } from './icons.tsx';

export const Tip = (props: { text: string }) => (
  <span class="tip" aria-hidden="true">
    {props.text}
  </span>
);

interface IconButtonProps {
  name: IconName;
  label: string;
  onClick: () => void;
}

export const IconButton = (props: IconButtonProps) => (
  <button
    type="button"
    class="icon"
    aria-label={props.label}
    onClick={() => props.onClick()}
  >
    <Icon name={props.name} />
    <Tip text={props.label} />
  </button>
);

export const ListButton = (props: { goToList: () => void }) => (
  <IconButton name="inbox" label="All PRs" onClick={props.goToList} />
);

interface OutsideLinkProps {
  href: string;
  class: string;
  label?: string;
  title?: string;
  children: JSX.Element;
}

export const OutsideLink = (props: OutsideLinkProps) => (
  <a
    class={props.class}
    href={props.href}
    target="_blank"
    rel="noopener noreferrer"
    title={props.title}
    aria-label={props.label}
  >
    {props.children}
  </a>
);
