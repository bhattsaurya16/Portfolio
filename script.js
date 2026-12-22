(() => {
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  const header = document.querySelector('.header');
  const menu = document.querySelector('.menu');
  const navigation = document.querySelector('.navlinks');
  const theme = document.querySelector('.theme');
  const links = [...navigation.querySelectorAll('a[href^="#"]')];
  const sections = links.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);
  const hero = document.querySelector('.hero');

  const syncTheme = () => {
    const light = root.dataset.theme === 'light';
    theme.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    document.querySelector('meta[name="theme-color"]').content = light ? '#f4f0ff' : '#110d17';
  };
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('portfolio-theme-v2', root.dataset.theme); } catch {}
    syncTheme();
  });
  syncTheme();

  const closeMenu = () => {
    navigation.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open menu');
  };
  menu.addEventListener('click', () => {
    if (navigation.classList.contains('open')) { closeMenu(); return; }
    navigation.classList.add('open');
    menu.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-label', 'Close menu');
  });
  links.forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('click', e => { if (!header.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navigation.classList.contains('open')) { closeMenu(); menu.focus(); }
  });

  if ('IntersectionObserver' in window && !motion.matches) {
    root.classList.add('js');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    }), { threshold: .06 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }
  let scheduled = false;
  function update() {
    scheduled = false;
    const y = scrollY;
    const range = root.scrollHeight - innerHeight;
    root.style.setProperty('--progress', Math.min(1, Math.max(0, range > 0 ? y / range : 0)));
    header.classList.toggle('scrolled', y > 40);
    let active = null;
    sections.forEach(section => { if (section.getBoundingClientRect().top < innerHeight * .36) active = section.id; });
    if (range > 0 && y >= range - 8) active = sections.at(-1)?.id;
    links.forEach(a => {
      const selected = a.hash === '#' + active;
      a.classList.toggle('active', selected);
      if (selected) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current');
    });
  }
  function schedule() { if (!scheduled) { scheduled = true; requestAnimationFrame(update); } }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  update();

  // Pointer-reactive cards and buttons, only on precision-pointer devices.
  if (fine.matches && !motion.matches) {
    document.querySelectorAll('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX-r.left)/r.width-.5, y = (e.clientY-r.top)/r.height-.5;
        el.style.setProperty('--rx', (-y*7)+'deg');
        el.style.setProperty('--ry', (x*7)+'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx','0deg');el.style.setProperty('--ry','0deg'); });
    });
    document.querySelectorAll('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--bx', ((e.clientX-r.left-r.width/2)*.12)+'px');
        el.style.setProperty('--by', ((e.clientY-r.top-r.height/2)*.18)+'px');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--bx','0px');el.style.setProperty('--by','0px'); });
    });
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX-r.left-r.width/2)*.025)+'px');
      hero.style.setProperty('--my', ((e.clientY-r.top-r.height/2)*.025)+'px');
    }, { passive: true });
  }

  // A canvas field of flowing, luminous ribbons. Paused when the hero is
  // offscreen, the tab is hidden, or reduced motion is requested.
  const canvas = document.querySelector('#field');
  const ctx = canvas.getContext('2d');
  if (ctx) {
    let w=0,h=0,frame=0,visible=true,last=0,px=.65,py=.5,targetX=.65,targetY=.5;
    const palette=['#c9a5ff','#926eff','#d7ff4f','#ff8eae'];
    function fit() {
      const r=hero.getBoundingClientRect(), d=Math.min(devicePixelRatio||1, 1.5);
      w=r.width;h=r.height;canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));
      ctx.setTransform(d,0,0,d,0,0);
    }
    const canRun=()=>visible&&!document.hidden&&!motion.matches;
    function draw(now) {
      frame=0;
      if (!canRun()) return;
      if (now-last<30) { frame=requestAnimationFrame(draw);return; }
      last=now;const t=now*.00026;px+=(targetX-px)*.05;py+=(targetY-py)*.05;
      ctx.clearRect(0,0,w,h);
      const count=w<800?11:22;
      for(let i=0;i<count;i++){
        const q=i/(count-1), x0=w*(.28+q*.20), y0=h*(.76+q*.17);
        const amplitude=(.13+q*.14)*h, phase=t+q*2.8;
        ctx.beginPath();ctx.moveTo(x0,y0);
        ctx.bezierCurveTo(w*(.56+Math.sin(phase)*.07),h*(.31+q*.12)+(py-.5)*h*.13,w*(.74+Math.cos(phase)*.09)+(px-.5)*w*.18,h*(.04+q*.49)-amplitude*Math.sin(phase*.9),w*(1.15+q*.12),h*(.26+q*.45));
        ctx.strokeStyle=palette[i%palette.length];ctx.globalAlpha=.08+q*.16;ctx.lineWidth=1.25;ctx.stroke();
      }
      ctx.globalAlpha=1;
      frame=requestAnimationFrame(draw);
    }
    function start(){if(canRun()&&!frame){frame=requestAnimationFrame(draw);}}
    function stop(){if(frame){cancelAnimationFrame(frame);frame=0;}if(motion.matches)ctx.clearRect(0,0,w,h);}
    fit();addEventListener('resize',fit,{passive:true});
    if('IntersectionObserver'in window){new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)start();else stop();},{threshold:0.01}).observe(hero);}
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start();});
    motion.addEventListener?.('change',()=>{if(motion.matches)stop();else start();});
    if(fine.matches)hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width;targetY=(e.clientY-r.top)/r.height;},{passive:true});
    start();
  }

  document.getElementById('year').textContent = new Date().getFullYear();
})();
