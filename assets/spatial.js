/* Perspective point renderer shared by the three interactive illustrations.
   Positions, normals and wave propagation are calculated in model coordinates. */
(() => {
  'use strict';
  const {sin,cos,sqrt,exp,pow,abs,max,min,PI}=Math;
  const TAU=PI*2, GOLDEN=PI*(3-sqrt(5));
  const clamp=(v,a,b)=>max(a,min(b,v));
  const rng=initial=>()=>((initial=(Math.imul(initial,1664525)+1013904223)>>>0)/4294967296);
  const chinese=document.documentElement.lang.startsWith('zh');
  const vertex=[
    'attribute vec2 center;',
    'attribute float diameter, alpha, tint;',
    'uniform vec2 viewport;',
    'uniform vec3 low, high;',
    'varying vec4 paint;',
    'void main(){',
    '  gl_Position=vec4(2.0*center.x/viewport.x-1.0, 1.0-2.0*center.y/viewport.y, 0.0, 1.0);',
    '  gl_PointSize=max(1.0,diameter);',
    '  paint=vec4(mix(low,high,tint),alpha*min(1.0,diameter*diameter));',
    '}'
  ].join(' ');
  const fragment=[
    'precision mediump float;',
    'varying vec4 paint;',
    'void main(){',
    '  float radius=length(gl_PointCoord-0.5);',
    '  gl_FragColor=vec4(paint.rgb,paint.a*(1.0-smoothstep(0.275,0.50,radius)));',
    '}'
  ].join(' ');
  const rgb=hex=>[1,3,5].map(n=>parseInt(hex.slice(n,n+2),16)/255);
  function pointBuffer(canvas,capacity) {
    const data=new Float32Array(capacity*5);
    let count=0, program, buffer, flat;
    let gl=canvas.getContext('webgl',{antialias:false,alpha:true,depth:false,powerPreference:'low-power'});
    function init(){
      const shader=(type,source)=>{
        const sh=gl.createShader(type);
        gl.shaderSource(sh,source);
        gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
        return sh;
      };
      program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
      gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      buffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
      for(const [attr,size,start] of [['center',2,0],['diameter',1,8],['alpha',1,12],['tint',1,16]]){
        const loc=gl.getAttribLocation(program,attr);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc,size,gl.FLOAT,false,20,start);
      }
      gl.enable(gl.BLEND);
    }
    if(gl){
      try{init()}catch{
        const other=canvas.cloneNode(false);
        canvas.replaceWith(other);canvas=other;gl=null;
      }
    }
    if(!gl) flat=canvas.getContext('2d');
    else{
      canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
      canvas.addEventListener('webglcontextrestored',()=>{init();canvas.dispatchEvent(new Event('redraw'))});
    }
    // All points have already undergone the same perspective transform for both paths.
    function flush(low,high){
      const w=canvas.width,h=canvas.height;
      if(gl && !gl.isContextLost()){
        gl.viewport(0,0,w,h);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform2f(gl.getUniformLocation(program,'viewport'),w,h);
        gl.uniform3fv(gl.getUniformLocation(program,'low'),rgb(low));
        gl.uniform3fv(gl.getUniformLocation(program,'high'),rgb(high));
        gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,count));
        gl.drawArrays(gl.POINTS,0,count/5);
      }else if(flat){
        flat.clearRect(0,0,w,h);
        for(let i=0;i<count;i+=5){
          const side=data[i+2]*.76;
          flat.globalAlpha=clamp(data[i+3],0,1);
          flat.fillStyle=data[i+4]>.52?high:low;
          flat.fillRect(data[i]-side*.5,data[i+1]-side*.5,side,side);
        }
      }
      count=0;
    }
    return {canvas,flush,put(x,y,size,a,tint){
      data[count++]=x;data[count++]=y;data[count++]=size;data[count++]=a;data[count++]=tint;
    }};
  }

  // Radial samples keep their own phases as the wave travels out from the tip.
  function membrane(){
    const rings=[];
    for(let j=0;j<78;j++){
      const r=4+3.53*j,segments=88+2*j;
      const samples=[];
      for(let i=0;i<segments;i++){
        const a=i*TAU/segments;
        const d=r*(1+.05*sin(2*a+.9)+.037*cos(3*a-.4));
        const offset=(sin(2*a+d*.013)*.071+sin(3*a-.8)*.04)*r;
        const amp=45*exp(-pow(d/177,1.65));
        samples.push(r*cos(a),r*sin(a),offset,amp*cos(d*.079),amp*sin(d*.079));
      }
      rings.push({data:Float32Array.from(samples),opacity:.64*(1-pow(r/284,1.72))});
    }
    return rings;
  }

  // A smooth union of an enamel crown and two tapering roots. The gradients
  // supply viewing-angle-dependent rim light instead of a baked-in silhouette.
  function molar(){
    const union=(a,b,k)=>min(a,b)-pow(max(0,k-abs(a-b)),2)/(4*k);
    function surface(x,y,z){
      const X=x-.045*sin(3*y),Z=z+.09*y,xx=abs(X),zz=abs(Z);
      const fissure=.16*cos(X*5.2+.32)*cos(Z*2.3)-.075*cos(Z*6-.4)+.025*sin(6*Z+6*X);
      const a=xx/(.98-.125*y),b=zz/.83,c=abs(y+.59-clamp(-y-.16,0,1)*fissure)/.69;
      let d=(a*a*a+b*b*b+c*c*c-1)*.23;
      const h=clamp((y+.23)/1.88,0,1);
      for(let side=-1;side<=1;side+=2){
        const u=X-side*(.38+.23*h-.048*cos(6*y+side)+.107*h*h);
        const v=Z-.08*side*h,neck=max(0,-y-.19),end=max(0,y-(side>0?1.38:1.51));
        const radius=.528-.23*h-.226*h*h;
        d=union(d,sqrt(u*u+v*v*.76+neck*neck+end*end*3)-radius,.215);
      }
      return d;
    }
    const points=[],rand=rng(69),epsilon=.004;
    for(let i=0;i<455000;i++){
      const x=rand()*2.5-1.25,y=rand()*3.5-1.69,z=rand()*2.24-1.21;
      const d=surface(x,y,z);
      if(abs(d)>.034 && !(abs(d)<.17 && rand()<.025))continue;
      const nx=surface(x+epsilon,y,z)-d,ny=surface(x,y+epsilon,z)-d,nz=surface(x,y,z+epsilon)-d;
      const l=1/(sqrt(nx*nx+ny*ny+nz*nz)+1e-7);
      points.push(100*x,-100*y,100*z,nx*l,-ny*l,nz*l,
        (.38+.62*rand())*(abs(d)>.034?.26:1),.92+rand()*1.24);
    }
    return Float32Array.from(points);
  }
  function line(ctx,points,opacity,width=1){
    ctx.beginPath();ctx.globalAlpha=opacity;ctx.lineWidth=width;
    for(const p of points)ctx.lineTo(p[0],p[1]);
    ctx.stroke();
  }
  function circle(ctx,p,r,a,fill=false){
    ctx.globalAlpha=a;ctx.beginPath();ctx.arc(p[0],p[1],r,0,TAU);
    if(fill)ctx.fill();else ctx.stroke();
  }
  function view(canvas,overlay,type){
    const isWave=type==='wave', tooth=type==='dental';
    const g=overlay.getContext('2d'),cloud=isWave?null:pointBuffer(canvas,tooth?36000:300);
    if(isWave)canvas.remove();
    let samples, width=0,height=0,dpr=1;
    let dark;
    function setTheme(){
      const mode=document.documentElement.dataset.theme;
      dark=(mode ? mode==='dark' : matchMedia('(prefers-color-scheme:dark)').matches);
    }
    function size(w,h){
      dpr=clamp(devicePixelRatio||1,1.5,2.5);
      width=Math.round(w*dpr);height=Math.round(h*dpr);
      for(const c of cloud?[cloud.canvas,overlay]:[overlay]){
        if(c.width!==width)c.width=width;
        if(c.height!==height)c.height=height;
      }
    }
    function render(yaw,pitch,zoom,time){
      if(!width||!height)return;
      if(!samples)samples=isWave?membrane():tooth?molar():[];
      const tint=dark?'#b4c9d4':'#384f65',accent=dark?'#e2c590':'#87652d';
      const roll=isWave?.218:tooth?-.16:.09;
      const cr=cos(roll),sr=sin(roll),sy=sin(yaw),cy=cos(yaw),cp=cos(pitch),sp=sin(pitch);
      // Camera basis, with positive Z towards the viewer.
      const xx=cr*cy-sr*sp*sy,xy=-sr*cp,xz=cr*sy+sr*sp*cy;
      const yx=-sr*cy-cr*sp*sy,yy=-cr*cp,yz=-sr*sy+cr*sp*cy;
      const zx=-cp*sy,zy=sp,zz=cp*cy;
      const extent=isWave?max(428,130+abs(sp)*458):tooth?388:398;
      const scale=min(width/(isWave?590:tooth?430:520),height/extent)*zoom;
      const midX=width*(isWave?.517:.5),midY=height*(isWave?.536:tooth?.487:.52);
      const camera=isWave?1690:1120;
      const project=(x,y,z)=>{
        const k=scale*camera/(camera-zx*x-zy*y-zz*z);
        return [midX+(xx*x+xy*y+xz*z)*k,midY+(yx*x+yy*y+yz*z)*k];
      };
      const data=samples,put=cloud?.put;
      g.clearRect(0,0,width,height);g.globalAlpha=1;
      g.fillStyle=g.strokeStyle=tint;
      const W=width,unit=clamp(scale,.68*dpr,1.27*dpr);
      const spat=clamp(scale,.70*dpr,1.45*dpr);
      if(tooth){
        for(let i=0;i<data.length;i+=8){
          const x=data[i],y=data[i+1],z=data[i+2],a=data[i+3],b=data[i+4],c=data[i+5];
          const depth=zx*x+zy*y+zz*z, k=scale*camera/(camera-depth);
          const facing=zx*a+zy*b+zz*c;
          const light=clamp(.49+.3*facing-.26*(xx*a+xy*b+xz*c)-.31*(yx*a+yy*b+yz*c),.12,1);
          const rim=pow(1-abs(facing),3.2);
          const shade=dark?light:1-light;
          const alpha=(.14+.61*rim+.54*shade)*data[i+6]*(.83+.36*facing);
          put(midX+(xx*x+xy*y+xz*z)*k,midY+(yx*x+yy*y+yz*z)*k,
              data[i+7]*spat*clamp(k/scale,.7,1.25),alpha,clamp(rim*.65+.64*shade,0,1));
        }
        cloud.flush(dark?'#91a5ae':'#748b96',dark?'#edf0ec':'#243f51');
        return;
      }
      if(isWave){
        // Each contour shares the membrane's phase and 3D camera transform.
        const phase=time*.91,cs=cos(phase),sn=sin(phase);
        g.lineWidth=.8*spat;
        g.lineJoin='round';
        for(const ring of samples){
          const points=ring.data;
          g.beginPath();
          for(let i=0;i<points.length;i+=5){
            const x=points[i],z=points[i+1],y=points[i+2]+points[i+3]*cs+points[i+4]*sn;
            const k=scale*camera/(camera-zx*x-zy*y-zz*z);
            g.lineTo(midX+(xx*x+xy*y+xz*z)*k,midY+(yx*x+yy*y+yz*z)*k);
          }
          g.globalAlpha=ring.opacity;
          g.closePath();
          g.stroke();
        }
      }
      // Receiver positions on a Fermat spiral and wavefronts bound to the tip.
      const sy0=isWave?120:46;
      const tip=project(0,sy0,0),end=project(158,164,-6);
      const pulse=(time*.285+.13)%1;
      if(isWave){
        g.setLineDash([3*unit,5*unit]);
        line(g,[tip,project(0,0,0)],.53,.9*unit);g.setLineDash([]);
      }else{
        for(let j=0;j<256;j++){
          const r=sqrt(j+.5)*13.2,theta=j*GOLDEN;
          const p=project(r*cos(theta),-91,r*sin(theta));
          const hit=clamp(1-abs(r-230*pulse)/25,0,1);
          if(j%4===0)line(g,[tip,p],.08+.12*hit,.75*unit);
          put(p[0],p[1],(4.4+1.2*hit)*spat,.9,hit);
        }
        cloud.flush(tint,accent);
        for(let j=0;j<6;j++){
          const r=(j+pulse)*19,curve=[];
          for(let k=0;k<=96;k++)curve.push(project(r*cos(k*TAU/96),sy0,r*sin(k*TAU/96)));
          line(g,curve,.58*(1-r/120),1.1*unit);
        }
      }
      const dx=end[0]-tip[0],dy=end[1]-tip[1],len=max(1,Math.hypot(dx,dy)),offset=4*unit;
      line(g,[tip,end],.94,(isWave?1.45:2.6)*unit);
      line(g,[tip,[end[0]-dy/len*offset,end[1]+dx/len*offset]],.83,.92*unit);
      g.fillStyle=accent;g.strokeStyle=accent;
      circle(g,tip,4.1*unit,1,true);g.lineWidth=unit;circle(g,tip,8*unit,.65);
      if(isWave){
        const side=dx>=0?-1:1;
        const font=clamp(scale*13,11*dpr,15*dpr);
        g.font='400 '+font+'px "Helvetica Neue",Arial,sans-serif';
        const label=chinese?'针尖':'Needle tip';
        const tx=tip[0]+side*min(82*unit,W*.138),ty=tip[1]-16*unit;
        const edge=tx+side*(g.measureText(label).width+10*dpr);
        if(edge>0 && edge<W && ty>26*dpr){
          line(g,[[tip[0]+side*12*unit,tip[1]],[tx-side*16*unit,tip[1]],[tx-side*4*unit,ty]],.87,.93*unit);
          g.textAlign=side>0?'left':'right';g.textBaseline='middle';
          g.lineWidth=4*dpr;g.strokeStyle=dark?'#152331':'#faf8f2';g.strokeText(label,tx,ty);
          g.fillStyle=dark?'#f5efe3':'#213c50';g.fillText(label,tx,ty);
        }
      }
    }
    setTheme();
    return {render,size,setTheme};
  }
  window.JLScene={view};
})();
