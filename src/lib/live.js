/** Broadcast so Overview / Activity can refresh without a full reload. */
export function notifyDataChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("fintrack:data"));
}

export function onDataChanged(handler) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("fintrack:data", handler);
  window.addEventListener("focus", handler);
  return () => {
    window.removeEventListener("fintrack:data", handler);
    window.removeEventListener("focus", handler);
  };
}
