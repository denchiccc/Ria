// The account menu belongs to the application shell, which loads before the 3D viewer.
export function installAccountMenu() {
  const header = document.querySelector('.header');
  const menu = document.getElementById('mobile-menu-toggle');
  const media = matchMedia('(max-width: 900px)');
  menu.setAttribute('aria-controls', 'account-nav public-actions');
  const setOpen = open => {
    header.classList.toggle('mobile-menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
  };

  menu.addEventListener('click', () => setOpen(menu.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('click', event => {
    if (event.target.closest('.account-actions button, .account-actions a, #public-actions button, #logout, .brand')) setOpen(false);
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target)) setOpen(false);
  });
  // Mobile Safari may omit clicks on plain text. Consume the dismissal tap so
  // collapsing the header cannot activate a link that moves under the finger.
  document.addEventListener('touchend', event => {
    if (menu.getAttribute('aria-expanded') === 'true' && !header.contains(event.target)) {
      event.preventDefault();
      setOpen(false);
    }
  }, {passive:false});
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      menu.focus();
    }
  });
  window.addEventListener('hashchange', () => setOpen(false));
  media.addEventListener('change', () => setOpen(false));
}
