// Without JavaScript each link navigates to its example in normal reading order.
for (const explorer of document.querySelectorAll('[data-example-explorer]')) {
  const list = explorer.querySelector('.lp-tabs');
  const tabs = Array.from(list.querySelectorAll('[data-example-tab]'));
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
  if (!tabs.length || panels.some(panel => !panel)) continue;

  function select(index) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
  }

  list.setAttribute('role', 'tablist');
  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tab.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(index);
    });
    tab.addEventListener('keydown', event => {
      const last = tabs.length - 1;
      let next;
      switch (event.key) {
        case 'ArrowLeft': next = index ? index - 1 : last; break;
        case 'ArrowRight': next = index === last ? 0 : index + 1; break;
        case 'Home': next = 0; break;
        case 'End': next = last; break;
        case ' ': next = index; break;
        default: return;
      }
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });
  });
  const hashIndex = () => tabs.findIndex(tab => tab.hash === location.hash);
  select(Math.max(0, hashIndex()));
  window.addEventListener('hashchange', () => {
    const index = hashIndex();
    if (index >= 0) {
      select(index);
      panels[index].scrollIntoView({block:'nearest'});
    }
  });
}
