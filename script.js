(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('.header');
  const menu = document.querySelector('.menu');
  const navigation = document.querySelector('.navlinks');
  const theme = document.querySelector('.theme');
  const links = [...navigation.querySelectorAll('a[href^="#"]')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);

  function syncTheme() {
    const light = root.dataset.theme === 'light';
    theme.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    document.querySelector('meta[name="theme-color"]').content = light ? '#f8f7f3' : '#101218';
  }
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
    syncTheme();
  });
  syncTheme();

  function closeMenu() {
    navigation.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open menu');
  }
  menu.addEventListener('click', () => {
    const opening = !navigation.classList.contains('open');
    if (!opening) return closeMenu();
    navigation.classList.add('open');
    menu.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-label', 'Close menu');
  });
  links.forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && navigation.classList.contains('open')) { closeMenu(); menu.focus(); } });
  document.addEventListener('click', e => { if (!header.contains(e.target)) closeMenu(); });
  if ('IntersectionObserver' in window && !reduced.matches) {
    root.classList.add('js');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }

  let scheduled = false;
  const portrait = document.querySelector('[data-parallax]');
  function update() {
    scheduled = false;
    const y = window.scrollY;
    const range = root.scrollHeight - innerHeight;
    root.style.setProperty('--progress', Math.min(1, Math.max(0, range > 0 ? y / range : 0)));
    header.classList.toggle('scrolled', y > 10);
    let active = null;
    sections.forEach(section => { if (section.getBoundingClientRect().top < innerHeight * .33) active = section.id; });
    links.forEach(link => {
      const selected = link.hash === '#' + active;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
    if (!reduced.matches && innerWidth > 760 && y < innerHeight) portrait.style.setProperty('--parallax', Math.min(16, y * .035) + 'px');
    else portrait.style.setProperty('--parallax', '0px');
  }
  function requestUpdate() { if (!scheduled) { scheduled = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  update();
  document.querySelector('#year').textContent = new Date().getFullYear();
})();
