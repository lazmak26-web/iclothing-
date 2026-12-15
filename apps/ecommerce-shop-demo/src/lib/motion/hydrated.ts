// Whether the app has hydrated in this tab: false while the server renders and while the page the
// visitor landed on hydrates, true for everything mounted after that (client navigations).
// SiteMotion marks it once, on mount.
let hydrated = false;

export function markHydrated() {
  hydrated = true;
}

export function isHydrated() {
  return hydrated;
}
