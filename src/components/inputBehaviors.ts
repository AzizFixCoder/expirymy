import type { FocusEvent } from "react";

/**
 * Selects the field's whole content on focus, so the first keystroke replaces
 * it instead of appending. Runs immediately and again on the next frame, since
 * some browsers reset the selection after the focus event settles.
 */
export function selectAllOnFocus(e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) {
  const el = e.target;
  el.select();
  requestAnimationFrame(() => el.select());
}
