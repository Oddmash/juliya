const explicit = new Map<HTMLElement, number>();
const scoped = new Map<HTMLElement, () => void>();
const overlaps = (a: HTMLElement, b: HTMLElement) => a.contains(b) || b.contains(a);

export const isExplicitlyManaged = (element: HTMLElement) => [...explicit.keys()].some(owner => overlaps(owner, element));
export const isScopeManaged = (element: HTMLElement) => scoped.has(element);

export const claimExplicit = (element: HTMLElement) => {
  explicit.set(element, (explicit.get(element) ?? 0) + 1);
  for (const [owner, release] of scoped) if (overlaps(owner, element)) release();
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
  if (isExplicitlyManaged(element) || [...scoped.keys()].some(owner => overlaps(owner, element))) return false;
  scoped.set(element, release);
  return true;
};

export const releaseScoped = (element: HTMLElement) => { scoped.delete(element); };
