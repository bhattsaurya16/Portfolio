(() => {
  const root = document.documentElement, header = document.querySelector('.header');
  const hero = document.querySelector('.hero'), navigation = document.querySelector('.navlinks');
  const menu = document.querySelector('.menu'), motionToggle = document.querySelector('.motion-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  let manuallyPaused = false;
  try { manuallyPaused = localStorage.getItem('portfolio-motion') === 'paused'; } catch {}
  const motionEnabled = () => !reduced.matches && !manuallyPaused;
  const revealables = [...document.querySelectorAll('.reveal,.reveal-title,.reveal-media')];
  let observer;

  function syncMotion(initial = false) {
    root.classList.toggle('motion', motionEnabled());
    root.classList.toggle('motion-off', !motionEnabled());
    motionToggle.textContent = reduced.matches ? 'Reduced motion enabled' : manuallyPaused ? 'Resume motion' : 'Pause motion';
    motionToggle.disabled = reduced.matches;
    motionToggle.setAttribute('aria-pressed', String(!motionEnabled()));
    if (observer) observer.disconnect();
    if (motionEnabled() && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          entry.target.classList.add('visible'); observer.unobserve(entry.target);
        }
      }, { threshold: .045 });
      revealables.forEach(el => { if (!el.classList.contains('visible')) observer.observe(el); });
    } else revealables.forEach(el => el.classList.add('visible'));
    if (!initial) update();
  }
  motionToggle.addEventListener('click', () => {
    manuallyPaused = !manuallyPaused;
    try { localStorage.setItem('portfolio-motion', manuallyPaused ? 'paused' : 'enabled'); } catch {}
    syncMotion();
  });
  reduced.addEventListener?.('change', () => syncMotion());

  function closeMenu() {
    navigation.classList.remove('open');
    menu.setAttribute('aria-expanded','false');
    menu.setAttribute('aria-label','Open menu');
  }
  menu.addEventListener('click', () => {
    if (navigation.classList.contains('open')) return closeMenu();
    navigation.classList.add('open');
    menu.setAttribute('aria-expanded','true');
    menu.setAttribute('aria-label','Close menu');
  });
  const links = [...navigation.querySelectorAll('a')];
  const sections = links.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);
  links.forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && navigation.classList.contains('open')) { closeMenu(); menu.focus(); } });
  document.addEventListener('click', e => { if (!header.contains(e.target)) closeMenu(); });

  let scheduled = false;
  function update() {
    scheduled = false;
    const y = scrollY, range = root.scrollHeight - innerHeight;
    root.style.setProperty('--progress', Math.min(1, Math.max(0, range > 0 ? y / range : 0)));
    header.classList.toggle('scrolled', y > 32);
    let active = null;
    sections.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .36) active = s.id; });
    if (range > 0 && y >= range - 8) active = sections.at(-1)?.id;
    links.forEach(a => {
      const current = a.hash === '#' + active;
      a.classList.toggle('active', current);
      if (current) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current');
    });
    // Scroll scrubs the portrait through a cinematic push-in and fade.
    const progress = motionEnabled() ? Math.min(1, Math.max(0,y / hero.offsetHeight)) : 0;
    root.style.setProperty('--hero-y', (progress * 104) + 'px');
    root.style.setProperty('--hero-scale', 1+progress*.12);
    root.style.setProperty('--hero-opacity', 1-progress*.67);
    root.style.setProperty('--title-y', (progress * -22) + 'px');
    root.style.setProperty('--title-opacity', 1-progress*.55);
  }
  function schedule() { if (!scheduled) { scheduled=true; requestAnimationFrame(update); } }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule, {passive:true});

  if (fine.matches) {
    hero.addEventListener('pointermove', e => {
      if (!motionEnabled()) return;
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mouse-x', ((e.clientX-r.left)/r.width*100)+'%');
      hero.style.setProperty('--mouse-y', ((e.clientY-r.top)/r.height*100)+'%');
    }, {passive:true});
    const project = document.querySelector('.workflow-media'), windowEl = project.querySelector('.workflow-window');
    project.addEventListener('pointermove', e => {
      if (!motionEnabled()) return;
      const r = project.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height;
      project.style.setProperty('--project-x', x*100+'%');
      project.style.setProperty('--project-y', y*100+'%');
      windowEl.style.setProperty('--rx',(0.5-y)*4+'deg');
      windowEl.style.setProperty('--ry',(x-.5)*4+'deg');
    });
    project.addEventListener('pointerleave', () => {windowEl.style.setProperty('--rx','0deg');windowEl.style.setProperty('--ry','0deg');});
  }

  // Abstract illustration, not empirical research data. Only visual motion.
  const canvas = document.querySelector('.forecast-canvas'), ctx=canvas.getContext('2d');
  if (ctx) {
    let width=0,height=0,frame=0,visible=false,last=0;
    function fit() {
      const rect=canvas.getBoundingClientRect(), d=Math.min(devicePixelRatio||1,1.5);
      width=rect.width;height=rect.height;canvas.width=Math.max(1,Math.round(width*d));canvas.height=Math.max(1,Math.round(height*d));
      ctx.setTransform(d,0,0,d,0,0); draw(0,false);
    }
    function trend(x,t,offset) {
      return height*(.76-.57*x + .09*Math.sin(x*14+t*.6+offset) + .045*Math.sin(x*32-t*.4+offset));
    }
    function draw(now,animate=true){
      if(animate && (!visible||document.hidden||!motionEnabled())) {frame=0;return;}
      if(animate&&now-last<32){frame=requestAnimationFrame(draw);return;}
      if(animate)last=now;
      ctx.clearRect(0,0,width,height); const t=motionEnabled()?now*.00038:0;
      for(let j=0;j<4;j++){
        ctx.beginPath();
        for(let n=0;n<=110;n++){
          const x=n/110,y=trend(x,t,j*.42)+(j-1.5)*height*.035;
          if(!n)ctx.moveTo(width*x,y);else ctx.lineTo(width*x,y);
        }
        ctx.strokeStyle=j===2?'#a9bfdc':'#546c94';ctx.lineWidth=j===2?1.8:1;ctx.globalAlpha=j===2?.9:.4;ctx.stroke();
      }
      ctx.globalAlpha=1;
      if(animate)frame=requestAnimationFrame(draw);
    }
    function start(){if(visible&&motionEnabled()&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);}
    function stop(){if(frame)cancelAnimationFrame(frame);frame=0;}
    fit();addEventListener('resize',fit,{passive:true});
    if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)start();else stop();},{threshold:.1}).observe(canvas);
    else visible=true;
    document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
    motionToggle.addEventListener('click',()=>{if(motionEnabled())start();else{stop();draw(0,false)}});
    reduced.addEventListener?.('change',()=>{if(motionEnabled())start();else{stop();draw(0,false)}});
    start();
  }
  syncMotion(true);update();
  document.getElementById('year').textContent=new Date().getFullYear();
})();
