import { isEmbedded } from "./Embedded.mjs";

function copySelection(value, doc) {
  const previous = doc.activeElement;
  const field = doc.createElement("textarea");
  field.value = value;
  field.readOnly = true;
  field.style.position = "fixed";
  field.style.opacity = "0";
  try {
    doc.body.appendChild(field);
    field.focus({ preventScroll: true });
    field.select();
    return doc.execCommand("copy") === true;
  } catch {
    return false;
  } finally {
    field.remove();
    previous?.focus?.({ preventScroll: true });
  }
}

export async function copyText(value, win = window) {
  // In the embedded monitor, use the click while it still has user activation.
  const embedded = isEmbedded(win);
  if (embedded && copySelection(value, win.document)) return true;
  try {
    await win.navigator.clipboard.writeText(value);
    return true;
  } catch {
    return !embedded && copySelection(value, win.document);
  }
}
