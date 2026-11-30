const explicit = new WeakMap<HTMLElement, number>();
const scoped = new WeakMap<HTMLElement, () => void>();

export const isExplicitlyManaged = (element: HTMLElement) => explicit.has(element);
export const isScopeManaged = (element: HTMLElement) => scoped.has(element);

export const claimExplicit = (element: HTMLElement) => {
  explicit.set(element, (explicit.get(element) ?? 0) + 1);
  scoped.get(element)?.();
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    const count = explicit.get(element) ?? 0;
    if (count <= 1) explicit.delete(element);
    else explicit.set(element, count - 1);
  };
};

export const claimScoped = (element: HTMLElement, release: () => void) => {
  if (explicit.has(element) || scoped.has(element)) return false;
  scoped.set(element, release);
  return true;
};

export const releaseScoped = (element: HTMLElement) => { scoped.delete(element); };
