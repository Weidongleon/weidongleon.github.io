(() => {
  'use strict';
  const zh=document.documentElement.lang.startsWith('zh');
  const t=(en,cn)=>zh?cn:en;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const icons={
    orbit:'<path d="M7 7C4 8 2 10 2 12c0 3 5 5 10 5 6 0 10-2 10-5 0-2-2-4-6-5M7 3v4H3"/><ellipse cx="12" cy="12" rx="4" ry="10"/>',
    pause:'<path d="M8 5v14M16 5v14" stroke-width="2.7"/>',
    play:'<path d="M6 4l13 8-13 8Z"/>',
    reset:'<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>',
    expand:'<path d="M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6"/>',
    close:'<path d="M5 5l14 14M19 5L5 19"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>'
  };
  const svg=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+icons[name]+'</svg>';
  const labels={
    play:t('Play animation','播放动画'),pause:t('Pause animation','暂停动画'),reset:t('Reset view','复位视角'),
    expand:t('Expand 3D view','放大查看'),close:t('Close 3D view','退出放大'),
    plus:t('Zoom in','放大'),minus:t('Zoom out','缩小')
  };
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const viewer=document.createElement('dialog');
  viewer.id='viewer';
  document.body.appendChild(viewer);
  viewer.addEventListener('click',e=>{
    if(e.target===viewer)viewer.close();
  });
  function drawLogo(el,n,center,space){
    for(let i=0;i<n;i++){
      const a=2.39996323*i,r=space*Math.sqrt(i+.32);
      const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
      dot.setAttribute('cx',center+r*Math.cos(a));dot.setAttribute('cy',center+r*Math.sin(a));
      dot.setAttribute('r',1.1+.46*i/n);
      dot.setAttribute('fill','currentColor');el.appendChild(dot);
    }
  }
  drawLogo(document.querySelector('.orb'),72,20,2.21);

  function setup(root){
    const home=root.parentElement,model=root.dataset.model;
    const area=root.querySelector('.orbit'),caption=root.querySelector('.caption'),buttons=root.querySelector('.model-buttons');
    const tip=document.createElement('div');
    tip.className='orbit-hint';
    tip.innerHTML=svg('orbit')+'<span>'+t('Drag to rotate','拖动旋转')+'</span>';
    tip.setAttribute('aria-hidden','true');area.appendChild(tip);
    function setIcon(button,name){
      button.innerHTML=svg(name);button.setAttribute('aria-label',labels[name]);
    }
    function control(name,fn){
      const button=document.createElement('button');button.type='button';setIcon(button,name);
      button.addEventListener('click',fn);buttons.appendChild(button);return button;
    }
    const tooth=model==='dental',wave=model==='wave';
    const initialYaw=tooth?-.34:.045,initialPitch=tooth?-.175:wave?.562:.495;
    let yaw=initialYaw,pitch=initialPitch,zoom=1,time=0,frame=0,last=0;
    let active=!motion.matches,visible=false,drag=null,expanded=false,renderer=null;
    let width=0,height=0,dirty=true;
    function paint(){
      if(!visible||!width||!height||document.hidden)return;
      if(!renderer){
        renderer=window.JLScene.view(area.querySelector('.particles'),area.querySelector('.lines'),model);
        renderer.size(width,height);
      }
      renderer.render(yaw,pitch,zoom,time);dirty=false;
    }
    function draw(now){
      frame=0;
      if(!visible||document.hidden||(viewer.open&&!expanded))return;
      const advance=active&&!drag;
      if(dirty || (advance && now-last>=1000/32)){
        const dt=last?clamp((now-last)*.001,0,.056):0;
        if(advance){time+=dt;yaw+=dt*(tooth?.145:wave?.052:.095)}
        last=now;paint();
      }
      if(advance)request();
    }
    function request(){
      if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw);
    }
    function invalidate(){dirty=true;request()}
    function play(on){
      active=on;last=0;setIcon(playButton,on?'pause':'play');invalidate();
    }
    function reset(){
      yaw=initialYaw;pitch=initialPitch;time=0;last=0;
      resizeModel(1);
    }
    function resizeModel(value){
      zoom=clamp(value,.7,1.65);
      smaller.disabled=zoom<=.7;bigger.disabled=zoom>=1.65;
      invalidate();
    }
    function move(dx,dy){
      yaw+=dx;
      pitch=clamp(pitch+dy,-1.5,1.5);
      invalidate();
    }
    const smaller=control('minus',()=>resizeModel(zoom-.16));
    const bigger=control('plus',()=>resizeModel(zoom+.16));
    smaller.hidden=bigger.hidden=true;
    const playButton=control(active?'pause':'play',()=>play(!active));
    control('reset',reset);
    const expandButton=control('expand',()=>{
      if(expanded){viewer.close();return}
      expanded=true;smaller.hidden=bigger.hidden=false;
      const title=document.createElement('div');
      title.className='caption';title.textContent=root.dataset.title;
      caption.replaceWith(title);
      setIcon(expandButton,'close');
      viewer.setAttribute('aria-label',root.dataset.title);
      viewer.appendChild(root);
      viewer.showModal();
      expandButton.focus({preventScroll:true});
      viewer.addEventListener('close',()=>{
        expanded=false;
        smaller.hidden=bigger.hidden=true;resizeModel(1);
        title.replaceWith(caption);
        setIcon(expandButton,'expand');
        home.appendChild(root);
        expandButton.focus({preventScroll:true});
      },{once:true});
    });
    area.addEventListener('keydown',event=>{
      const key=event.key;
      if(key.startsWith('Arrow')){
        const step=event.shiftKey?.35:.13;
        move(key==='ArrowLeft'?-step:key==='ArrowRight'?step:0,key==='ArrowUp'?-step:key==='ArrowDown'?step:0);
      }else if(key===' ')play(!active);
      else if(key==='Home'||key.toLowerCase()==='r')reset();
      else if(expanded && ['+','=','-'].includes(key))resizeModel(zoom+(key==='-'?-.14:.14));
      else return;
      event.preventDefault();
    });
    area.addEventListener('pointerdown',event=>{
      if(drag||!event.isPrimary||event.button!==0)return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY};
      area.setPointerCapture(event.pointerId);
      area.classList.add('dragging');
    });
    area.addEventListener('pointermove',event=>{
      if(!drag||drag.id!==event.pointerId)return;
      const factor=4.25/Math.max(200,Math.min(width,height));
      move((event.clientX-drag.x)*factor,(event.clientY-drag.y)*factor*.78);
      drag.x=event.clientX;drag.y=event.clientY;
    });
    function finish(event){
      if(!drag||drag.id!==event.pointerId)return;
      drag=null;last=0;area.classList.remove('dragging');invalidate();
    }
    for(const name of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(name,finish);
    area.addEventListener('wheel',e=>{
      if(!expanded||e.ctrlKey)return;
      e.preventDefault();resizeModel(zoom*Math.exp(-.0018*e.deltaY));
    },{passive:false});
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting&&entry.intersectionRatio>0;
      last=0;invalidate();
    },{threshold:[0,.001]}).observe(area);
    new ResizeObserver(([entry])=>{
      width=entry.contentRect.width;height=entry.contentRect.height;
      if(width&&height){renderer?.size(width,height);invalidate()}
    }).observe(area);
    area.addEventListener('redraw',invalidate,true);
    document.addEventListener('visibilitychange',()=>{last=0;invalidate()});
    document.addEventListener('themechange',()=>{renderer?.setTheme();invalidate()});
    motion.addEventListener('change',()=>play(!motion.matches));
    viewer.addEventListener('close',()=>{last=0;invalidate()});
  }
  document.querySelectorAll('.scene').forEach(setup);
})();
