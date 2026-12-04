// Only first-party tools on this allowlist may request a return from login.
// Keep the allowlist literal: URL normalization must not turn arbitrary input
// into a destination, including protocol-relative or double-encoded URLs.
export function authReturnTarget(location) {
  if (location?.pathname !== '/app.html') return null;
  const values = new URLSearchParams(location.search || '').getAll('returnTo');
  return values.length === 1 && ['/converter/','/sketch/index.html','/subscription.html','/script-shop.html','/account.html'].includes(values[0]) ? values[0] : null;
}

export function createAuthReturn({location = globalThis.location, history = globalThis.history} = {}) {
  let consumed = false;
  return {
    redirect() {
      if (consumed) return false;
      const target = authReturnTarget(location);
      if (!target) return false;
      consumed = true;
      // Replacing the login entry prevents Back from repeating the return.
      location.replace(target);
      return true;
    },
    discard() {
      consumed = true;
      const parameters = new URLSearchParams(location.search || '');
      if (!parameters.has('returnTo')) return;
      parameters.delete('returnTo');
      const query = parameters.toString();
      history.replaceState(history.state ?? null, '', `${location.pathname}${query ? '?' + query : ''}${location.hash || ''}`);
    },
  };
}
