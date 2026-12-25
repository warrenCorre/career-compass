/** A short message at the bottom of the screen, for something that happened behind the scenes. */
let current = '';
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export const getNotice = () => current;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function show(text: string) {
  current = text;
  listeners.forEach((listener) => listener());
}

export function notify(text: string) {
  clearTimeout(timer);
  show(text);
  timer = setTimeout(() => show(''), 4000);
}
