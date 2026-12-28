// Silent, clock-driven scopes. The coordinates and colours follow the 1100 × 904 VOYD editor.
(() => {
  'use strict';
  const preview = document.getElementById('voyd-preview');
  if (!preview || preview.querySelector('canvas')) return;
  const zoom = preview.querySelector('.zoom');
  const image = zoom.querySelector('img');
  const toggle = document.getElementById('voyd-motion');
  const dialog = document.getElementById('voyd-zoom');
  const stage = preview.parentElement;
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 904;
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d');
  if (!g) return;
  const {sin, cos, PI, floor, abs, min, max} = Math;
  const tau = 2 * PI, ink = '#030506', green = '#14ff64', white = '#ebf4f0';
  const fract = x => x - floor(x);
  const phase = t => t * (144 / 60);
  const count = [4,0,2,0,2,0,0,3,4,0,0,3,2,0,2,3];
  const rolls = [1,1,1,2,1,1,1,4,1,1,1,1,1,1,1,2];
  const pitch = [0,12,13,12,0,13,12,7,12,13,0,7,12,0,7,13];

  function screen(x,y,w,h,draw) {
    g.save();
    g.translate(x,y);
    g.beginPath();
    g.rect(0,0,w,h);
    g.clip();
    g.globalAlpha = 1;
    g.fillStyle = ink;
    g.fillRect(0,0,w,h);
    draw(w,h);
    g.restore();
  }
  function rect(x,y,w,h,alpha=1,color=green) {
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.fillRect(x,y,w,h);
  }
  function stroke(alpha=1,width=1,color=green) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.globalAlpha = alpha;
    g.stroke();
  }
  function light(width=2,alpha=1) {
    stroke(.09*alpha,width+6);
    stroke(.16*alpha,width+2.5);
    stroke(alpha,width);
    stroke(.72*alpha,.65,white);
  }
  function dot(x,y,r,a) {
    g.beginPath();
    g.arc(x,y,r,0,tau);
    g.globalAlpha = a;
    g.fillStyle = green;
    g.fill();
  }
  function flare(x,y,r,a=1) {
    dot(x,y,r*3,.1*a);
    dot(x,y,r*1.7,.26*a);
    dot(x,y,r,a);
    rect(x-r*.46,y-r*.46,r*.92,r*.92,a,white);
  }
  function segment(x1,y1,x2,y2) {
    g.moveTo(x1,y1);
    g.lineTo(x2,y2);
  }
  function grid(w,h,n) {
    g.beginPath();
    for (let i=1;i<n;i++) segment(w*i/n,0,w*i/n,h);
    for (let i=1;i<4;i++) segment(0,h*i/4,w,h*i/4);
    stroke(.42,.8,'#34443e');
  }

  // The step envelope drives the dial meter, wave crests and the four wet returns.
  function pulse(beat) {
    const step = beat*4, i = floor(step), u = fract(step);
    const attack = sin(PI*u)**2 * (.78+.22*sin(PI*u*rolls[i&15])**2);
    return .15 + .15*count[i&15]*attack + .24*(.5+.5*sin(tau*(beat-.16)));
  }

  // Perspective traces drift through the screen at successively delayed phases.
  const windowShape = Float32Array.from({length:121},(_,i)=>sin(i*PI/120));
  function terrain(t,beat,energy) {
    // Retain the native corner readouts. Clear the old cutoff marker between them.
    rect(112,109,197,18,1,ink);
    screen(15,127,400,159,(w,h)=>{
      g.beginPath();
      for (let i=-7;i<=7;i++) segment(w*(.5+.054*i),7,w*(.5+.102*i),h-4);
      for (let i=0;i<10;i++) {
        const y=7+(h-11)*(i/9)**1.47;
        segment(0,y,w,y);
      }
      stroke(.13,.8);
      for (let j=29;j>=0;j--) {
        const depth=j/29, z=t-.033*j;
        const bend=tau*(z*.32+depth*.69)+.3*sin(z*3.6);
        const power=1+.18*sin(5*z)+.28*energy*(1-depth);
        const shift=depth*.048*sin(2.7*z);
        g.beginPath();
        for (let k=0;k<=120;k++) {
          const u=k/120, a=u*tau;
          const x=w*(.5+(u-.5)*(1.12-.39*depth)+shift);
          const ridge=sin(1.5*a-bend)+.48*sin(3.2*a+1.18*bend)+.22*sin(7.1*a-3.7*z);
          const grain=sin(a*13+4.6*z+3*sin(a*3+z))+.52*sin(29*a-6*z);
          const y=110-76*depth-windowShape[k]*power*(.92-.24*depth)*(17*ridge+5.4*grain);
          g.lineTo(x,y);
        }
        if (!j) light(2.25);
        else stroke(.79-.55*depth,j%7===0?1.6:1);
      }
    });
    const x=218+86*sin(beat*PI/2)+29*sin(beat*PI*1.5+.5)+10*energy;
    rect(x,110,1.5,176,.62);
    rect(x-1.5,110,4.5,4);
    rect(x-1.5,282,4.5,4);
  }

  // Nine travelling grain heads, each with its own orbit, direction and spray.
  const spray=Array.from({length:64},(_,i)=>({
    a:i*2.39996, speed:.22+.78*fract(i*.7548776), tail:fract(i*.618034)
  }));
  function cloud(t,beat,energy) {
    screen(444,128,344,158,(w,h)=>{
      g.beginPath();
      for(let y=6;y<h;y+=14) for(let x=7;x<w;x+=14) g.rect(x,y,1.2,1.2);
      g.fillStyle='#2c4538';
      g.fill();
      g.beginPath();
      for (let i=0;i<=154;i++) {
        const u=i/154;
        const env=9+9*sin(17*u-t*4)**2+9*energy;
        const wave=sin(143*u+t*6+2*sin(u*42+t*2))+.55*sin(284*u-t*9);
        g.lineTo(u*w,82+env*wave+7*sin(u*13+t*3.4));
      }
      stroke(.48,1.12);
      for(let j=0;j<9;j++) {
        const age=fract(t*(.48+j*.026)+j/9);
        const n=floor(t*(.48+j*.026)+j/9);
        const dir=(j%3===0?-1:1);
        const seed=7.13*j+3.91*n;
        const x=w*(.5+.295*sin(5.74*seed)+dir*(age-.5)*.42);
        const y=h*(.49+.32*sin(2.68*seed)+.092*sin(6*age+seed));
        const shine=sin(PI*age)**.65, spin=seed+age*6*dir;
        const size=6+age*22+energy*5;
        for(const s of spray) {
          const r=size*s.speed, d=age*s.tail;
          const px=x+cos(s.a+spin)*r-dir*d*68;
          const py=y+sin(s.a+spin)*r*.78+sin(7*d+seed)*12;
          const k=1+1.45*(1-s.tail);
          rect(px,py,k,k,shine*(1-.85*s.tail));
        }
        flare(x,y,2.8+energy,shine);
        rect(x-5,y-.6,10,1.2,shine,white);
        rect(x-.6,y-5,1.2,10,shine,white);
      }
    });
  }
  function menace(t,energy) {
    // Keep the actual percentage, tick marks and knob. Only the signal moves.
    screen(910,244,81,46,()=>{
      for(let j=-14;j<=14;j++) {
        const envelope=(1-.45*abs(j)/14)*(.55+.45*sin(.5*j+5*t));
        const r=1+(4+energy*15)*envelope*(.48+.52*abs(sin(.86*j+t*15)));
        rect(40+2.6*j,23-r,1.65,r*2,.9);
      }
    });
    g.beginPath();
    for(let j=0;j<=128;j++) {
      const a=(j/128-.5)*tau*.75;
      const r=90+(3+energy*6)*sin(a*8-t*5)*(.5+.5*sin(a*17+t*4));
      g.lineTo(950+r*sin(a),206-r*cos(a));
    }
    stroke(.3+.28*energy,1.2);
  }

  function orbit(x,y,rx,ry,angle,alpha,point) {
    g.beginPath();
    g.ellipse(x,y,rx,ry,angle,0,tau);
    stroke(alpha,1.2);
    if (point!==undefined) {
      const dx=rx*cos(point), dy=ry*sin(point);
      flare(x+dx*cos(angle)-dy*sin(angle),y+dy*cos(angle)+dx*sin(angle),2,alpha);
    }
  }

  function rack(t,beat,energy) {
    // Mirage: ripples expand out of a moving reflection.
    screen(15,465,251,106,(w,h)=>{
      for(let k=0;k<18;k++) {
        const u=fract(k/18+beat*.132);
        const x=w/2+15*u*sin(t*3-u*6);
        const y=h*(.65-.25*u)-9*sin(t*4-u*6)-energy*4;
        orbit(x,y,w*(.02+.44*u),h*u*.34,0,(1-u)**.74,k%3?undefined:k+t*2.6+u);
      }
      flare(w/2,h*.65-9*sin(t*4)-energy*4,2.5+energy);
    });
    // Strata: delayed envelopes climb through a stack of planes.
    screen(285,465,251,106,(w,h)=>{
      for(let k=0;k<9;k++) {
        const u=fract(k/9+beat*.125), z=t-1.2*u;
        const fade=sin(PI*u), x=w/2+12*sin(z*3), y=h*(.88-u*.76);
        const dx=73+20*sin(3*z), dy=10+3*sin(5*z);
        g.beginPath();
        g.moveTo(x-dx,y); g.lineTo(x,y-dy); g.lineTo(x+dx,y);
        g.lineTo(x,y+dy); g.closePath();
        stroke(fade*.76,1.1);
        g.beginPath();
        for(let j=0;j<=48;j++) {
          const v=j/48, a=tau*v;
          const trace=sin(a*4+6*z)+.7*sin(a*14-9*z)+sin(a*17+3*z);
          g.lineTo(x+(2*v-1)*dx,y-sin(PI*v)*(3+energy*2.7)*trace);
        }
        stroke(fade,1.35);
      }
      flare(w/2,h*(.85-.7*fract(beat*.5)),2.4);
    });
    // Ratchet: the cursor reads across repeated slices of one pattern.
    screen(555,465,251,106,(w,h)=>{
      const scan=w*(.05+.9*fract(beat*.5));
      for(let i=0;i<64;i++) {
        const x=13+3.54*i, offset=i%13;
        const peak=abs(sin(offset*.65+t*5)+.65*cos(i*1.27-t*8));
        const r=4+(13*peak+19*energy)*(1-offset/22);
        rect(x,h/2-r,2.1,2*r,.9,abs(scan-x)<10?white:green);
      }
      rect(scan-1,14,2,h-28);
      flare(scan,14,2.8);
    });
    // Vortex: orbiting focal points tug at the inner rings.
    screen(825,465,251,106,(w,h)=>{
      const r=beat*1.8;
      for(let k=0;k<22;k++) {
        const u=k/21;
        const x=w*(.5+.16*cos(r*.64+u*4)*(1-u));
        const y=h*(.5+.2*sin(r*.87+u*3)*(1-u));
        const angle=.32*cos(u*3.1+.72*sin(r*.47)+r*.61);
        orbit(x,y,w*(.05+.32*u),h*(.04+.3*u)*(1+.15*energy),angle,
          .24+.72*sin(u*PI),k%3?undefined:7.8*u+r);
      }
    });
  }

  function sequence(beat) {
    screen(14,663,304,72,()=>{
      g.translate(1,2);
      grid(300,68,12);
      g.beginPath();
      for(let i=0;i<=36;i++) {
        const a=i*.7-beat*PI;
        g.lineTo(i*8.33,34+14*sin(a)+7*cos(2.3*a)+4*sin(5*a));
      }
      stroke(.51,1.15,'#aec1ba');
      for(let k=3;k>=0;k--) {
        g.beginPath();
        let y=0;
        for(let i=0;i<=144;i++) {
          y=34-23*sin(tau*(beat*2+(i/144-1)*1.54-.025*k));
          g.lineTo(5+2*i,y);
        }
        if (k) stroke(.45-.1*k);
        else { light(2.35); flare(293,y,2.9); }
      }
    });
    screen(343,658,748,80,()=>{
      g.translate(6,7);
      grid(736,68,16);
      const position=fract(beat/4)*16, step=floor(position);
      for(let i=0;i<16;i++) {
        const x=46*i, on=step===i, y=53-43*(pitch[i]+4)/24;
        if(on || i%4===0) rect(x,0,46,68,on?.16:.043);
        if(!count[i]) continue;
        for(let j=0;j<rolls[i];j++) {
          rect(x+2+j*44/rolls[i],y,27/rolls[i],8,on?1:.36+.15*count[i],on?white:green);
        }
        rect(x+2,66,10*count[i],2,.55);
      }
      const scan=46*position;
      rect(scan-1,0,2,68);
      flare(scan,3,2.8);
    });
  }

  function draw(t) {
    const beat=phase(t), energy=pulse(beat);
    g.clearRect(0,0,canvas.width,canvas.height);
    terrain(t,beat,energy);
    cloud(t,beat,energy);
    menace(t,energy);
    rack(t,beat,energy);
    sequence(beat);
  }

  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=preference.matches, visible=false, ready=false;
  let frame=0, last=null, time=.26;
  function tick(now) {
    if(last===null || now-last>=15) {
      if(last!==null) time+=min(.1,(now-last)/1000);
      draw(time);
      last=now;
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    toggle.toggleAttribute('data-paused',paused);
    toggle.title=(paused?'Play':'Pause')+' VOYD animation';
    toggle.setAttribute('aria-label',toggle.title);
    const active=ready && visible && !paused && !document.hidden;
    if(active && !frame) {
      last=null;
      frame=requestAnimationFrame(tick);
    } else if(!active && frame) {
      cancelAnimationFrame(frame);
      frame=0;
    }
  }
  function mount() {
    if(ready || !image.naturalWidth) return;
    ready=true;
    zoom.append(canvas);
    toggle.hidden=false;
    g.lineJoin='round';
    sync();
  }
  if(image.complete) mount();
  else image.addEventListener('load',mount,{once:true});
  const observer=new IntersectionObserver(entries=>{
    visible=entries[entries.length-1].isIntersecting;
    sync();
  });
  observer.observe(preview);
  document.addEventListener('visibilitychange',sync);
  preference.addEventListener('change',()=>{paused=preference.matches;sync();});
  toggle.addEventListener('click',()=>{paused=!paused;sync();});

  // Move the same preview into the viewer so the clock and pause state survive zooming.
  if(typeof dialog.showModal==='function') {
    const fullLabel=zoom.getAttribute('aria-label');
    const scroller=dialog.querySelector('.voyd-scroll');
    zoom.setAttribute('aria-haspopup','dialog');
    zoom.addEventListener('click',event=>{
      if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if(dialog.open) { dialog.close(); return; }
      const box=image.getBoundingClientRect();
      const u=event.detail?(event.clientX-box.left)/box.width:.5;
      const v=event.detail?(event.clientY-box.top)/box.height:.5;
      scroller.append(preview);
      zoom.setAttribute('aria-label','Close full-size VOYD interface');
      dialog.showModal();
      // On a phone the full-size panel pans to the display that was tapped.
      const left=scroller.scrollWidth*u-scroller.clientWidth/2;
      const top=dialog.scrollHeight*v-dialog.clientHeight/2;
      scroller.scrollLeft=left;
      dialog.scrollTop=top;
    });
    dialog.addEventListener('click',event=>{if(event.target===dialog) dialog.close();});
    dialog.addEventListener('close',()=>{
      stage.append(preview);
      zoom.setAttribute('aria-label',fullLabel);
      zoom.focus({preventScroll:true});
    });
  }
})();
