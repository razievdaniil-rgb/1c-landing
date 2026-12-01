const menuButton=document.querySelector('.menu-toggle');
const mobileMenu=document.getElementById('mobile-menu');
if(menuButton&&mobileMenu){
  const setMenu=open=>{mobileMenu.hidden=!open;menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');};
  menuButton.addEventListener('click',()=>setMenu(menuButton.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){const wasOpen=!mobileMenu.hidden;setMenu(false);if(wasOpen)menuButton.focus();}});
  mobileMenu.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>setMenu(false)));
  matchMedia('(min-width:851px)').addEventListener('change',event=>{if(event.matches)setMenu(false);});
}

const NS='http://www.w3.org/2000/svg';
document.querySelectorAll('[data-integration]').forEach(scene=>{
  const layer=scene.querySelector('[data-streams]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const receivers=new Map();
  const packets=[...scene.querySelectorAll('[data-from]')].map((path,index)=>{
    const trail=document.createElementNS(NS,'path');
    trail.setAttribute('d',path.getAttribute('d'));
    trail.setAttribute('class','integration-stream');
    const head=document.createElementNS(NS,'circle');
    head.setAttribute('r','3');head.setAttribute('class','stream-head');
    layer.append(trail,head);
    return {path,trail,head,length:path.getTotalLength(),offset:index*.193,speed:82+index*5,cycle:-1};
  });
  let time=0,previous=0,raf=0,visible=true;
  function draw(pulse=true){
    for(const packet of packets){
      const progress=time*packet.speed/packet.length+packet.offset;
      const cycle=Math.floor(progress);
      const distance=(progress%1)*packet.length;
      const point=packet.path.getPointAtLength(distance);
      const tail=Math.min(43,distance);
      packet.trail.setAttribute('stroke-dasharray',`${tail} ${packet.length+50}`);
      packet.trail.setAttribute('stroke-dashoffset',String(-(distance-tail)));
      packet.head.setAttribute('cx',point.x.toFixed(2));packet.head.setAttribute('cy',point.y.toFixed(2));
      if(pulse&&packet.cycle!==-1&&packet.cycle!==cycle){
        const key=packet.path.dataset.to;
        const node=scene.querySelector(`[data-module="${key}"]`);
        clearTimeout(receivers.get(key));node.classList.add('is-receiving');
        receivers.set(key,setTimeout(()=>node.classList.remove('is-receiving'),900));
      }
      packet.cycle=cycle;
    }
  }
  function frame(now){
    raf=0;
    if(reduced.matches||!visible||document.hidden){previous=0;return;}
    if(previous)time+=Math.min((now-previous)/1000,.08);
    previous=now;draw();raf=requestAnimationFrame(frame);
  }
  function sync(){
    cancelAnimationFrame(raf);raf=0;previous=0;
    if(!reduced.matches&&visible&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{rootMargin:'80px'});
  observer.observe(scene);draw(false);sync();
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);observer.disconnect();receivers.forEach(clearTimeout);},{once:true});
});

// Pause ambient motion while the page is hidden. CSS handles reduced motion.
const syncAmbient=()=>document.body.classList.toggle('motion-suspended',document.hidden);
document.addEventListener('visibilitychange',syncAmbient);
syncAmbient();
