// One 640 ms stride. Each row gives the knee, ankle, elbow and wrist.
// The planted foot travels backwards while the opposite knee comes through.
const poses=[
  [20.2,21.9,16.3,29.6, 10.1,9.3, 5.2,13.8],
  [18.9,24.2,20.6,32.5, 10.5,11,  7.6,16.3],
  [15.7,26.8,14.4,33.1, 12.2,15.3,16,19],
  [11.7,27.1, 7.8,32.8, 18.7,17.5,24,15.1],
  [ 7.4,25.1, 2.2,20.6, 22.6,16.7,29.2,12.4],
  [ 9.9,26.8, 3.1,22.8, 22.4,17.3,28,12.5],
  [15.1,27.2, 7.4,27.3, 17.9,19.5,24.2,17.1],
  [19.3,24.5,11.7,29.2, 12.6,15.7,14.3,20.8]
];
const motion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
function joint(t,k){
  const i=Math.floor(t),u=t-i;
  const a=poses[(i+7)%8][k],b=poses[i%8][k],c=poses[(i+1)%8][k],d=poses[(i+2)%8][k];
  return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
}
const amber=['#de581e','#ff8933','#ffcb71'];
const phosphor=['#57a76e','#adffa5','#d3ffc1'];
export function drawRunner(g,seconds,x,y,size,lcd=false,still=false){
  const fixed=motion?.matches||still;
  const phase=fixed?0:((Math.max(0,seconds)%0.64)/0.64)*8;
  const [far,near,head]=lcd?phosphor:amber;
  const drop=1-Math.cos(phase*Math.PI*.5);
  const hip=[11.8+.32*drop,19.8+drop],shoulder=[17.3,10.6+.87*drop];
  g.save();
  g.translate(x,y);g.scale(size/36,size/36);g.translate(-16,-16.8);
  g.lineCap='round';g.lineJoin='round';
  function line(color,width,point,x1,y1,x2,y2){
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;
    g.moveTo(...point);g.lineTo(x1,y1);if(x2!==undefined)g.lineTo(x2,y2);g.stroke();
  }
  function limb(t,from,k,width,ink){
    line(ink,width,from,joint(t,k),joint(t,k+1),joint(t,k+2),joint(t,k+3));
  }
  limb(phase+4,hip,0,4.45,far);
  limb(phase+4,shoulder,4,4.1,far);
  line(near,6.15,hip,...shoulder);
  limb(phase,hip,0,4.65,near);
  limb(phase,shoulder,4,4.2,near);
  g.beginPath();g.fillStyle=head;g.arc(23.2,4+.72*drop,3.9,0,Math.PI*2);g.fill();
  g.restore();
}

// A detached or hidden loader must leave no animation running during playback.
export function mountRunner(host,size=88,hold=false){
  const canvas=document.createElement('canvas');
  canvas.className='runman-stride';
  canvas.setAttribute('aria-hidden','true');
  canvas.width=canvas.height=Math.round(size*Math.min(3,Math.max(2,devicePixelRatio||1)));
  canvas.style.cssText='width:'+size+'px;height:'+size+'px;display:block;flex:none;pointer-events:none';
  host.prepend(canvas);
  const ctx=canvas.getContext('2d'),n=canvas.width,start=performance.now();
  function frame(now){
    if(!canvas.isConnected||host.hidden)return;
    const t=(now-start)/1000,settled=hold&&t>=3.84;
    ctx.clearRect(0,0,n,n);
    drawRunner(ctx,t,n/2,n/2,n*.93,false,settled);
    if(!(settled||motion?.matches))requestAnimationFrame(frame);
  }
  frame(start);
}

if(typeof document!=='undefined'){
  const loading=document.getElementById('loading');
  if(loading){
    loading.setAttribute('role','status');
    loading.style.cssText='inset:50% 0 auto;transform:translateY(-50%);z-index:2;pointer-events:none';
    mountRunner(loading,96);
    loading.firstElementChild.style.margin='0 auto 18px';
    const done=new MutationObserver(()=>{
      if(loading.hidden||!loading.querySelector('.runman-stride')){
        loading.querySelector('.runman-stride')?.remove();
        done.disconnect();
      }
    });
    done.observe(loading,{attributes:true,attributeFilter:['hidden'],childList:true});
  }
  const tile=document.querySelector('[data-runman-start]');
  if(tile){
    tile.querySelector('img').hidden=true;
    mountRunner(tile,78,true);
    tile.firstElementChild.style.width=tile.firstElementChild.style.height='1.27em';
  }
}
