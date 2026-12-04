// Public contact destinations are shared by the library, viewer and guide.
const groups = [
  {
    label: 'Разработчик МЕБЕЛЬ VIEW', name: 'Андрей Шуранов', action: 'Написать разработчику',
    links: [
      ['Telegram', 'https://t.me/ashuranov'],
      ['MAX', 'https://max.ru/u/f9LHodD0cOLxk_yTbhfrnTgfEn20qYRz_48IG70RnfdDzh-O_q3-a5vAGn8'],
    ],
  },
  {
    label: 'Сообщества', name: 'МЕБЕЛЬ VIEW', action: 'Открыть сообщество МЕБЕЛЬ VIEW',
    links: [
      ['Telegram', 'https://t.me/mebelview'],
      ['MAX', 'https://max.ru/join/1YzlAYpuMGvgRddoFdjakr2yOrh3-Siw6AeGbZIcgmc'],
    ],
  },
];

for (const host of document.querySelectorAll('[data-site-contacts]')) {
  const grid = document.createElement('div');
  grid.className = 'site-contacts-grid';
  for (const group of groups) {
    const section = document.createElement('div');
    section.className = 'site-contact-group';
    const label = document.createElement('p');
    label.className = 'site-contact-label';
    label.textContent = group.label;
    const name = document.createElement('strong');
    name.className = 'site-contact-name';
    name.textContent = group.name;
    const links = document.createElement('nav');
    links.className = 'site-contact-links';
    links.setAttribute('aria-label', `${group.label} — ${group.name}`);
    for (const [network, url] of group.links) {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', `${group.action} в ${network} (в новой вкладке)`);
      link.append(network);
      const arrow = document.createElement('span');
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      link.append(arrow);
      links.append(link);
    }
    section.append(label, name, links);
    grid.append(section);
  }
  const legal=document.createElement('nav');legal.className='site-legal-links';legal.setAttribute('aria-label','Юридическая информация МЕБЕЛЬ VIEW');
  for(const [label,file] of [['Реквизиты','legal.html'],['Конфиденциальность','privacy.html'],['Условия использования','terms.html'],['Cookies','cookies.html']]){
    const link=document.createElement('a');link.href='./'+file;link.textContent=label;link.target='_blank';link.rel='noopener noreferrer';legal.append(link);
  }
  host.replaceChildren(grid,legal);
}
