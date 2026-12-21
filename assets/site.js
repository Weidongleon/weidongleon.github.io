(() => {
  'use strict';
  const bar = document.querySelector('.bar');
  const nav = document.querySelector('#nav');
  const menu = document.querySelector('#hamburger');
  const actions = [...nav.querySelectorAll('a')];
  const sections = actions.map(link => document.querySelector(link.hash));
  const locale = document.querySelector('#locale');
  const translation = locale.getAttribute('href');
  const work = document.querySelector('.work');
  const choices = [...work.querySelectorAll('[data-pick]')];
  const key = 'jl-project';
  const read = name => { try {return sessionStorage.getItem(name)} catch {return null} };
  const write = (name,value) => { try {sessionStorage.setItem(name,value)} catch {} };
  function selectProject(button) {
    for (const choice of choices) {
      const selected = choice === button;
      const panel = document.getElementById(choice.getAttribute('aria-controls'));
      choice.setAttribute('aria-pressed',String(selected));
      panel.hidden = !selected;
      if (selected) {
        write(key,choice.dataset.pick);
      }
    }
  }
  choices.forEach((button,index) => {
    button.addEventListener('click',()=>selectProject(button));
    button.addEventListener('keydown',e=>{
      const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];
      if(!step) return;
      e.preventDefault();
      const next=choices[(index+step+choices.length)%choices.length];
      next.focus({preventScroll:true});
      selectProject(next);
    });
  });
  const initial=choices.find(x=>x.dataset.pick===read(key));
  if(initial && initial!==choices[0])selectProject(initial);
  const theme=document.querySelector('#theme-btn');
  const media=matchMedia('(prefers-color-scheme:dark)');
  const cn=document.documentElement.lang.startsWith('zh');
  const names=cn?{auto:'跟随系统',light:'浅色',dark:'深色'}:{auto:'System',light:'Light',dark:'Dark'};
  const picker=document.createElement('div');
  picker.className='theme-list';
  picker.id='theme-list';
  picker.setAttribute('role','group');
  picker.setAttribute('aria-label',cn?'外观':'Appearance');
  theme.setAttribute('aria-controls',picker.id);
  theme.after(picker);
  function displayPicker(on){
    picker.hidden=!on;
    theme.setAttribute('aria-expanded',String(on));
  }
  function showTheme(mode){
    theme.dataset.mode=mode;
    theme.setAttribute('aria-label',(cn?'当前主题为':'Current theme is ')+names[mode]);
    for(const item of picker.children)item.setAttribute('aria-pressed',String(item.dataset.mode===mode));
  }
  function themeChanged(){
    document.documentElement.classList.toggle('system-dark',media.matches);
    document.dispatchEvent(new Event('themechange'));
  }
  for(const [mode,title] of Object.entries(names)){
    const item=document.createElement('button');
    item.type='button';item.dataset.mode=mode;
    item.append(theme.querySelector('[data-icon="'+mode+'"]').cloneNode(true),title);
    item.addEventListener('click',()=>{
      const html=document.documentElement;
      if(mode==='auto')delete html.dataset.theme;
      else html.dataset.theme=mode;
      try{localStorage.setItem('theme',mode)}catch{}
      showTheme(mode);themeChanged();displayPicker(false);theme.focus({preventScroll:true});
    });
    picker.appendChild(item);
  }
  showTheme(document.documentElement.dataset.theme||'auto');
  displayPicker(false);
  theme.addEventListener('click',()=>displayPicker(picker.hidden));
  document.addEventListener('click',e=>{if(!theme.contains(e.target)&&!picker.contains(e.target))displayPicker(false)});
  document.addEventListener('focusin',e=>{if(!theme.contains(e.target)&&!picker.contains(e.target))displayPicker(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!picker.hidden){displayPicker(false);theme.focus({preventScroll:true})}
  });
  media.addEventListener('change',themeChanged);
  function toggleMenu(on) {
    if(on)displayPicker(false);
    bar.classList.toggle('expanded',on);
    menu.setAttribute('aria-expanded',String(on));
  }
  menu.addEventListener('click',()=>toggleMenu(!bar.classList.contains('expanded')));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && bar.classList.contains('expanded')){ toggleMenu(false);menu.focus() }
  });
  bar.addEventListener('focusout',e=>{if(!bar.contains(e.relatedTarget))toggleMenu(false)});
  matchMedia('(min-width: 881px)').addEventListener('change',()=>toggleMenu(false));

  const links = [...document.querySelectorAll('main :is(section[id], article[id], #wave-view, #roles, #bridge, #biography, #path, #teaching, #why, #publications, #founders)')];
  let current;
  function update() {
    const offset = bar.offsetHeight;
    const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight-3;
    const inView = sections.filter(s=>s.getBoundingClientRect().top<=offset+100).pop();
    const active = atEnd ? sections[sections.length-1] : inView;
    if(current!==active) {
      current=active;
      actions.forEach((link,i)=>{
        if(active===sections[i]) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    }
    bar.classList.toggle('floating',scrollY>16);
    const languageTarget=atEnd?'contact':links.filter(el=>{
      if(el.hidden || !el.getClientRects().length || (el.id==='wave-view' && window.innerWidth>740))return false;
      if(el.id==='bridge' && !el.closest('details').open)return false;
      if(el.id==='roles' && window.innerWidth>880 && (location.hash!=='#roles'||document.getElementById('biography').open))return false;
      if(el.classList.contains('poster')){
        const rect=el.getBoundingClientRect();
        return rect.top<innerHeight*.56 && rect.bottom>offset+60;
      }
      return el.getBoundingClientRect().top<=offset+70;
    }).pop()?.id;
    locale.href=translation+(languageTarget && languageTarget!=='top' ? '#'+languageTarget : '');
  }
  let frame=0;
  function schedule(){
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;update()});
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  addEventListener('pageshow',schedule);
  document.addEventListener('toggle',schedule,true);
  const details=[...document.querySelectorAll('details')];
  locale.addEventListener('click',()=>{
    update();
    write('jl-expanded',details.map(d=>d.open?'1':'0').join(''));
  });
  const expanded=read('jl-expanded');
  if(expanded){
    details.forEach((d,i)=>d.open=expanded[i]==='1');
    write('jl-expanded','');
  }
  function anchor(){
    const id=location.hash.slice(1);
    const target=document.getElementById(id);
    const disclosure=target?.closest('details');
    if(disclosure&&!disclosure.open){
      disclosure.open=true;
      target.scrollIntoView({block:'start',behavior:'instant'});
    }
    const project=choices.find(button=>button.dataset.pick===id || button.getAttribute('aria-controls')===id);
    if(project){
      const hidden=target?.hidden;
      selectProject(project);
      if(hidden)target.scrollIntoView({block:'start',behavior:'instant'});
    }
    schedule();
  }
  addEventListener('hashchange',anchor);
  anchor();
})();
