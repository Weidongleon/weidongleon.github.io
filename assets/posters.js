/* Illustrated studies and an architectural section for the biography. */
(() => {
  'use strict';
  const zh=document.documentElement.lang.startsWith('zh');
  const t=(en,cn)=>zh?cn:en;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{const n=clamp(x);return n*n*(3-2*n)};
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const icons={
    back:'<path d="M15 5l-7 7 7 7"/>',
    next:'<path d="M9 5l7 7-7 7"/>',
    pause:'<path d="M8 5v14M16 5v14" stroke-width="2.4"/>',
    play:'<path d="M6 4l13 8-13 8Z"/>',
    replay:'<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>'
  };
  function button(parent,icon,label,action){
    const el=document.createElement('button');
    el.type='button';
    el.addEventListener('click',action);
    parent.appendChild(el);
    function set(name,text){
      el.setAttribute('aria-label',text);
      el.title=text;
      el.innerHTML='<svg class="control-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
    }
    set(icon,label);
    return set;
  }

  // Advance by visible time only. Closing a disclosure or backgrounding a tab
  // preserves the exact illustration and the reader's pause choice.
  function timeline(node,duration,loop,draw,still){
    let playing=!reduced.matches,visible=false,time=playing?0:still,last=0,frame=0;
    const storageKey='jl-translate-'+node.id;
    try{
      const previous=JSON.parse(sessionStorage.getItem(storageKey));
      sessionStorage.removeItem(storageKey);
      if(previous && previous.zh!==zh && previous.time>=0 && previous.time<=duration){
        time=previous.time;
        playing=previous.playing&&!reduced.matches;
      }
    }catch{}
    document.getElementById('locale').addEventListener('click',()=>{
      try{sessionStorage.setItem(storageKey,JSON.stringify({zh,time,playing}))}catch{}
    });
    const controls=node.querySelector('.poster-controls');
    const update=button(controls,'pause','',()=>{
      if(time>=duration){time=0;playing=true}
      else playing=!playing;
      sync();
    });
    function tick(now){
      frame=0;
      if(!last||now-last>=32){
        if(last)time+=Math.min(.09,(now-last)/1000);
        last=now;
        if(time>=duration){
          if(loop)time%=duration;
          else{time=duration;playing=false;sync();return}
        }
        draw(time);
      }
      frame=requestAnimationFrame(tick);
    }
    function sync(){
      cancelAnimationFrame(frame);
      last=0;
      node.querySelector('figcaption').setAttribute('aria-live',playing?'off':'polite');
      draw(time);
      if(time>=duration)update('replay',t('Replay','重新播放'));
      else if(playing)update('pause',t('Pause','暂停'));
      else update('play',t('Play','播放'));
      if(playing&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
    }
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting&&entry.intersectionRatio>=.18;
      sync();
    },{threshold:[0,.18]}).observe(node);
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',()=>{
      playing=!reduced.matches;
      time=playing?0:still;
      sync();
    });
    sync();
    return seconds=>{playing=false;time=seconds;sync()};
  }

  // The three drawings use the same viewBox but different moving parts.
  function probe(){
    return `<g transform="rotate(-16 101 118)">
      <path d="M98 47C91 25 120 22 111 1M105 47C99 27 129 27 118 1" stroke-width="2"/>
      <path class="wash" d="M88 41h27l6 24 23 24q5 6 3 19l-1 6q-46 12-91 0l-1-10q0-10 6-16l21-22Z"/>
      <path class="surface" d="M88 41h21l1 26 11 22q3 6 2 17l-1 12q-38 2-67-4l-1-10q0-10 6-16l21-22Z"/>
      <path class="fine" d="M85 49h30M82 60h36M82 70L69 90M65 96q35 6 70 0M60 102q43 8 81 0"/>
      <path d="M55 109q45 11 91 0M53 114q48 12 94 0" stroke-width="2.5"/>
      ${repeat(9,i=>`<path class="fine" d="M${125+2*i} 97l${2+i*.22} -${15-i*.55}"/>`)}
      <path class="wash no-line" opacity=".64" d="M63 117L22 196Q97 237 179 196L138 117Q102 124 63 117"/>
      ${repeat(14,i=>`<path class="fine imprint" opacity=".6" d="M${64+i*5.55} 120L${23+i*11.8} ${196+18*Math.sin(i*Math.PI/13)}"/>`)}
      ${repeat(6,i=>`<path class="echo" d="M${60-i*7} ${129+i*13}Q100 ${140+i*17} ${141+i*7} ${129+i*13}"/>`)}
      </g>
      <g class="moving-needle" transform="translate(12 -7)">
        <path class="surface" d="M98 172l6-8 83-67 3 4-83 67Z"/>
        <path class="wash" d="M174 104l6 8 23-19-7-8Z"/>
        <path class="fine" d="M180 105l18-15M185 105l15-12"/>
        <circle class="solid no-line" cx="99" cy="171" r="3.6"/>
      </g>`;
  }
  function record(){
    return `<g transform="translate(6 3) rotate(7 110 110)">
       <rect x="62" y="24" width="129" height="176" class="wash" rx="4"/>
       <path class="surface" d="M58 20H183V193H58Z"/>
       <path class="wash" d="M93 16h15a10 10 0 0 1 20 0h16v16H93Z"/>
       <path d="M73 49h44m-44 8h87"/>
       ${repeat(4,i=>`<g transform="translate(0 ${76+28*i})">
         <path class="fine imprint" d="M74 0H142M74 6H${119+5*i}"/>
         <rect x="152" y="-6" width="14" height="14" rx="2"/>
         <path class="check" d="M154 0l5 5 10-13" pathLength="1" stroke-width="2.8"/>
       </g>`)}
      </g>
      <g transform="translate(0 9) rotate(-11 70 140)">
       <path class="surface" d="M66 94C29 77 9 105 19 134C23 145 27 151 27 167C27 190 40 218 48 214C55 211 54 158 67 160C81 162 81 217 91 215C100 215 108 183 108 164C108 142 127 125 118 103C111 86 90 84 78 90Q72 94 66 94Z"/>
       <path class="fine" d="M45 91Q59 94 73 103M26 122q-2-17 14-22M96 96Q113 99 111 115M57 158Q66 141 76 159M82 96Q77 96 73 100"/>
       ${repeat(6,i=>`<path class="fine imprint" d="M${27+i*2.5} ${135-i*.9}q7 12 7 28t${11+i*.5} ${44-i*4}M${110-i*2.6} ${136-i*1.5}q-7 11-7 26t-8 ${40-i*4}"/>`)}
      </g>`;
  }
  function hand(){
    const finger=(x,y,angle,height)=>{
      const h=height*.34;
      return `<g transform="translate(${x} ${y}) rotate(${angle})">
        ${repeat(3,i=>`<g transform="translate(0 ${-i*h})">
          <rect class="surface" x="-10" y="${-h}" width="20" height="${h+1}" rx="${i===2?9:6}"/>
          <rect class="wash" x="-5" y="${-h+3}" width="10" height="${h-6}" rx="4"/>
          <path class="fine" d="M-2 ${-h+7}V-6"/>
          <circle class="surface" r="4"/><circle class="solid no-line" r="1.6"/>
        </g>`)}
      </g>`;
    };
    return `<g transform="translate(3 -3) rotate(-7 110 140)">
       <path class="surface" d="M80 226l1-30-31-41 2-49 14-7 65-2 20 15-1 50-17 32 2 32"/>
       <path class="wash" d="M53 110l12-19 80 12 6 47-22 45H86l-30-44Z"/>
       <g class="thumb">${finger(69,168,-54,73)}</g>
       ${finger(67,107,-8,83)}${finger(93,101,-2,93)}${finger(119,106,6,84)}${finger(144,117,13,64)}
       <path class="surface" d="M61 128Q80 117 141 135L129 176 87 174Z"/>
       ${repeat(4,i=>`<path class="tendon" pathLength="1" d="M${67+25.5*i} ${[108,102,108,118][i]}Q${68+i*25} 153 ${91+i*10} 181"/>`)}
       ${repeat(5,i=>`<path class="fine" d="M${91+i*7} 179v25"/>`)}
       <rect class="wash" x="69" y="180" width="77" height="32" rx="6"/>
       <rect class="surface" x="86" y="184" width="40" height="24" rx="4"/>
       <circle cx="96" cy="196" r="5"/><path d="M106 193h13m-13 6h13"/>
       <path class="fine" d="M73 188h10m-10 5h10m-10 5h10m-10 5h10m46-15h12m-12 5h12m-12 5h12m-12 5h12"/>
      </g>`;
  }

  function study(){
    const plate=document.getElementById('roles');
    const threads=plate.querySelector('.threads'),sketch=plate.querySelector('.sketch');
    const fields=[...plate.querySelectorAll('.fields li')];
    const cases=[...plate.querySelectorAll('article')];
    const controls=plate.querySelector('.poster-controls');
    const counter=document.createElement('span');
    counter.className='counter';
    controls.appendChild(counter);
    const art={needle:probe,dental:record,hand};
    const hold=8;
    let current=-1,curves,parts;
    function select(i){
      current=i;
      const item=cases[i];
      const active=item.dataset.fields.split(' ').map(Number);
      cases.forEach(entry=>entry.hidden=entry!==item);
      sketch.innerHTML=art[item.dataset.case]();
      counter.textContent=(i+1)+' / '+cases.length;
      threads.innerHTML=repeat(fields.length,j=>{
        const on=active.includes(j);
        const y=25+50*j;
        fields[j].classList.toggle('in-use',on);
        const offset=(j-2)*6;
        return `<g transform="translate(4 ${y})">
          ${on ? repeat(5,k=>`<path pathLength="1" stroke-width="${k===2?1.05:.65}" opacity="${k===2?.95:.43}"
            d="M5 0 C${72-5*k} 0 ${46+9*k} ${125-y+(k-2)*16+offset} 132 ${125-y+offset+(k-2)*1.9}"/>`):''}
        </g>`;
      });
      curves=threads.querySelectorAll('path');
      parts={waves:sketch.querySelectorAll('.echo'),needle:sketch.querySelector('.moving-needle'),
        checks:sketch.querySelectorAll('.check'),tendons:sketch.querySelectorAll('.tendon')};
      plate.querySelector('figcaption').setAttribute('aria-label',active.map(j=>fields[j].textContent).join(zh?'、':', '));
    }
    function draw(seconds){
      const i=Math.floor(seconds/hold)%cases.length;
      if(current!==i)select(i);
      const elapsed=seconds%hold;
      const t=elapsed*.94;
      const fade=1-ease((elapsed-hold+.48)/.48);
      sketch.style.opacity=fade*(.62+.38*ease(elapsed));
      threads.style.opacity=fade;
      curves.forEach((path,k)=>{
        path.style.strokeDasharray='1';
        path.style.strokeDashoffset=1-ease((elapsed-.014*k)/1.05);
      });
      if(parts.needle){
        const a=8*(1+Math.cos(t));
        parts.needle.setAttribute('transform','translate('+a+' '+(-a*.8)+')');
        parts.waves.forEach((wave,k)=>wave.style.opacity=.47+.37*Math.cos(t*3.5-k*.87));
      }
      parts.checks.forEach((mark,k)=>{
        mark.style.strokeDasharray='1';
        mark.style.strokeDashoffset=1-ease((elapsed-.9-.6*k)/.55);
      });
      parts.tendons.forEach((tendon,k)=>{
        tendon.style.strokeDasharray='1';
        tendon.style.strokeDashoffset=1-ease((elapsed-.74-k*.28)/.73);
      });
    }
    function step(direction){
      const i=(current+direction+cases.length)%cases.length;
      seek(i*hold+3.7);
    }
    button(controls,'back',t('Previous project','上一个项目'),()=>step(-1));
    const seek=timeline(plate,hold*cases.length,true,draw,3.7);
    button(controls,'next',t('Next project','下一个项目'),()=>step(1));
  }

  // A continuous elevation. The buildings and both abutments stay fixed
  // while each span rises between them.
  function landscape(){
    function tree(x,y,h){
      return `<g transform="translate(${x} ${y}) scale(${h/46})">
        <path class="wash" d="M0-7C-14-8-12-19-9-24C-11-33-5-45 0-46C6-45 9-34 8-29C15-20 11-8 0-7Z"/>
        <path d="M0 0v-35m0 12-4-5m4 14 6-10m-6 6-6-4"/>
      </g>`;
    }
    function windows(x,y,n,rows,dx=13,dy=16){
      return repeat(rows,r=>repeat(n,i=>`<path class="wash" stroke-width="1.1" d="M${x+i*dx} ${y+r*dy}h6v9h-6Z"/>`));
    }
    const building=`<g transform="translate(36 0)">
       <path class="surface" d="M0 144v-48h116v48"/>
       <path class="wash" d="M-3 96l5-9h110l7 9ZM25 90V72h66v18"/>
       ${windows(4,105,2,2,11,17)}${windows(95,105,2,2,11,17)}
       <path class="surface" d="M31 77C31 56 47 47 54 43V33h8v10C70 47 85 56 85 77Z"/>
       <path class="fine" d="M43 77Q43 54 56 43M73 77Q73 54 60 43M58 44V75M48 76Q48 56 57 44M68 76Q68 56 59 44"/>
       <path d="M58 35V19M58 19l14 4-14 5M53 33h10M53 44h10M28 77h60v4H28Z"/>
       ${repeat(8,i=>`<path class="fine" d="M${33+7*i} 81v9"/>`)}
       <path class="surface" d="M22 98l36-15 36 15v4H22Z"/>
       <path class="fine" d="M22 98h72M35 95l23-9 23 9Z"/>
       <path class="shade" d="M27 103h62v33H27Z"/>
       ${repeat(6,i=>`<path class="surface" d="M${25+12*i} 103h6v34h-6Z"/>`)}
       <path class="surface" d="M22 140v-4h72v4M19 144v-4h78v4Z"/>
       <path d="M-10 144h134M-4 100h25m72 0h25"/>
     </g>`;
    const hospital=`<g transform="translate(849 0)">
       <path class="surface" d="M0 144V77h41v67m51 0V87h32v57"/>
       <path class="wash" d="M-2 76h44v4H-2Zm92 10h36v4H90Z"/>
       ${windows(6,87,3,3,11,17)}${windows(98,98,2,3,13,15)}
       <path class="surface" d="M37 144V50h57v94M44 50V40h28v10m8 0V34h4v16"/>
       <path class="wash" d="M33 48h65v6H33Z"/>
       <path class="solid" d="M62 59h7v7h7v7h-7v7h-7v-7h-7v-7h7Z"/>
       ${windows(43,87,4,2,13,16)}
       <path class="wash" d="M47 144v-22h37v22m-42-27h47v6H42Z"/>
       <path class="surface" d="M53 144v-17h25v17M65 144v-17"/>
       <path d="M-5 144h137"/>
     </g>`;
    const viaduct=repeat(6,i=>`<g class="span" transform="translate(${170+i*110} 0)">
      <g class="masonry">
        <path class="surface" d="M0 144H110V233H103V211A48 48 0 0 0 7 211V233H0Z"/>
        <path class="wash" d="M0 211A55 55 0 0 1 110 211H103A48 48 0 0 0 7 211Z"/>
        <path class="imprint fine" d="M0 152H110M0 156H110M20 162h9m52 0h9M9 169h11m70 0h11M3 176h9m86 0h9"/>
        ${repeat(15,j=>{
          const angle=Math.PI*j/14;
          return `<path stroke-width=".88" d="M${55-48*Math.cos(angle)} ${211-48*Math.sin(angle)}l${-7*Math.cos(angle)} ${-7*Math.sin(angle)}"/>`;
        })}
        <path class="surface" d="M0 210h9v4H0m110 0h-9v-4h9M0 229h10v5H0m110 0h-10v-5h10"/>
        <path class="wash" d="M0 144h110v5H0ZM48 155h14l-3 12h-8Z"/>
        <path stroke-width="1.4" d="M0 137h110"/>
        ${repeat(11,j=>`<path class="fine" d="M${j*10} 137v7"/>`)}
      </g>
    </g>`);
    return `<defs>
      <pattern id="bank-etch" patternUnits="userSpaceOnUse" width="6" height="6">
        <path d="M-1 5l6-6M1 7l6-6" stroke-width=".8" opacity=".43"/>
      </pattern>
      <path id="left-bank" d="M0 145H169L182 166 190 190 199 207 241 220 256 232H0Z"/>
      <path id="right-bank" d="M1000 145H831L820 157 810 187 792 201 764 220 740 232H1000Z"/>
      <clipPath id="river-bed"><path d="M170 115H830V201H816V234H184V201H170Z"/></clipPath>
    </defs>
    <g class="no-line">
      <circle cx="673" cy="74" r="49" fill="var(--plate-light)"/>
      <path fill="var(--plate-light)" d="M0 141Q60 129 145 110T305 108Q356 118 413 118C539 118 572 80 650 89S812 111 1000 63V224H0Z"/>
      <path class="wash" opacity=".65" d="M0 133Q78 123 187 89T431 128Q520 146 586 126Q783 60 870 113T1000 144V230H0Z"/>
      <path class="wash" d="M0 112Q117 86 299 147T597 172C790 118 919 114 1000 120V234H0Z"/>
    </g>
    <g class="fine imprint" opacity=".56">
      <path d="M251 50h73m8 0h18m-131 6h65M525 71h52m6 0h22M720 72h39m-19 5h45"/>
      <path d="M394 58q7-2 12 4 5-6 12-4M430 47q6-1 9 4 5-5 10-4M428 66q4-1 7 3 4-4 7-3" stroke-width="1.55"/>
      ${repeat(8,i=>`<path d="M0 ${151+i*9}C163 ${100+i*9} 299 ${158+i*8} 439 ${181+i*7}S818 ${73+i*12} 1000 ${127+i*12}"/>`)}
    </g>
    <path class="surface no-line" d="M0 232h1000v38H0Z"/>
    <path opacity=".5" d="M0 232h1000"/>
    ${repeat(47,i=>{
      const x=33+(i*149)%890,y=236+(i*29)%26;
      return `<path class="fine" opacity="${.64-(y-235)*.018}" d="M${x} ${y}h${13+(i*53)%56}"/>`;
    })}
    <g clip-path="url(#river-bed)">${viaduct}</g>
    ${repeat(2,i=>{
      const id=i?'right-bank':'left-bank';
      return `<use href="#${id}" class="wash no-line"/><use href="#${id}" fill="url(#bank-etch)" stroke="none"/>`;
    })}
    <use href="#left-bank"/><use href="#right-bank"/>
    <g class="fine" opacity=".5">
      <path d="M26 153H163l12 20 4 18 15 21 44 13M68 178h92l24 36M981 153H835l-11 14-10 25-16 14-30 19M923 163h-80l-14 22"/>
    </g>
    ${tree(22,144,41)}${tree(158,144,56)}${tree(10,144,27)}
    ${building}${hospital}${tree(838,144,46)}${tree(981,144,54)}${tree(993,144,34)}
    <path class="fall-line" d="M167 125Q257 28 345 232" stroke-dasharray="3 5"/>
    <ellipse class="ripple" cx="345" cy="234" rx="18" ry="4"/>
    <g class="idea">
      <circle class="surface" r="9" stroke-width="1.4"/>
      <circle class="solid no-line" r="5"/>
    </g>`;
  }

  function buildBridge(){
    const plate=document.getElementById('bridge');
    const image=plate.querySelector('svg.landscape');
    const captions=plate.querySelector('.question');
    const start=captions.textContent;
    const finish=t('What patients and clinicians experience in practice can shape the next prototype.',
      '患者与医生的实际体验，又会影响下一版原型的设计。');
    image.innerHTML=landscape();
    const spans=image.querySelectorAll('.masonry');
    const idea=image.querySelector('.idea');
    const trail=image.querySelector('.fall-line');
    const ripple=image.querySelector('.ripple');
    const steps=[...plate.querySelectorAll('.steps button')];
    const drop=2.95,perStep=3.25,crossing=drop+steps.length*perStep,end=crossing+3.9;
    let current;
    function draw(now){
      const stage=now<drop?-1:Math.min(6,Math.floor((now-drop)/perStep));
      if(current!==stage){
        current=stage;
        captions.textContent=stage<0?start:stage===6?finish:steps[stage].dataset.note;
        steps.forEach((s,i)=>s.setAttribute('aria-pressed',String(i===stage)));
      }
      spans.forEach((span,i)=>{
        const progress=ease((now-drop-i*perStep)/1.08);
        span.setAttribute('opacity',progress);
        span.setAttribute('transform','translate(0 '+(1-progress)*21+')');
        span.style.color=i===stage?'var(--ink)':'var(--plate-ink)';
      });
      const fall=clamp((now-.55)/1.65);
      const fade=1-ease((now-2.16)/.5);
      trail.setAttribute('opacity',.53*fall*(1-ease((now-2.3)/.9)));
      ripple.setAttribute('opacity',now<2.2?0:1-ease((now-2.2)/.9));
      ripple.setAttribute('rx',4+35*clamp((now-2.2)/.94));
      let x=167+180*fall-2*fall*fall,y=125-194*fall+301*fall*fall;
      if(stage>=0 && stage<6){
        x=225+stage*110;
        y=125;
        const elapsed=now-drop-stage*perStep;
        idea.setAttribute('opacity',ease((elapsed-.75)/.5)*(1-ease((elapsed-perStep+.43)/.43)));
      }else if(stage===6){
        const u=ease((now-crossing)/3.6);
        x=166+669*u;
        y=125-5*Math.sin(u*Math.PI);
        idea.setAttribute('opacity',ease((now-crossing)/.3));
      }else idea.setAttribute('opacity',fade);
      idea.setAttribute('transform','translate('+x+' '+y+')');
    }
    const seek=timeline(plate,end,false,draw,end);
    steps.forEach((step,i)=>step.addEventListener('click',()=>{
      seek(drop+i*perStep+2);
    }));
  }
  study();
  buildBridge();
})();
