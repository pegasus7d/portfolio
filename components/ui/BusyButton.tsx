import type { ComponentProps } from "react";

interface Props extends Omit<ComponentProps<"button">, "type" | "disabled" | "aria-disabled"> {
  busy: boolean;
}

/** A button that can be busy. Then a press does nothing, but the keyboard stays on it: the browser takes it away from a `disabled` button. */
export default function BusyButton({ busy, onClick, ...rest }: Props) {
  return <button {...rest} type="button" aria-disabled={busy || undefined} onClick={busy ? undefined : onClick} />;
}
