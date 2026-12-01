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
const sceneDefinitions={
  lead:{from:'site',to:'crm',caption:'Заявка с сайта передаётся в Битрикс24.',label:'заявка'},
  stock:{from:'one',to:'site',caption:'Товары и остатки из 1С обновляются на сайте.',label:'остатки'},
  pay:{from:'one',to:'crm',caption:'Информация об оплате из 1С появляется в CRM.',label:'оплата'},
  ai:{from:'crm',to:'ai',caption:'ИИ помогает разобрать обращение и подготовить ответ.',label:'обращение'},
};

document.querySelectorAll('[data-diagram]').forEach(scene=>{
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const packetLayer=scene.querySelector('[data-particles]');
  const toggle=scene.querySelector('[data-motion]');
  const caption=scene.querySelector('[data-caption]');
  const label=scene.querySelector('[data-flow-label]');
  const buttons=[...scene.querySelectorAll('.flow-selector button')];
  let mode=scene.dataset.mode||'all';
  let paused=motion.matches;
  let onscreen=true;
  let raf=0;
  let previousTime=0;
  let elapsed=0;
  let packets=[];
  const paths=Object.fromEntries([...scene.querySelectorAll('[data-route]')].map(path=>[path.dataset.route,{path,length:path.getTotalLength()}]));
  const receivers=new Map();
  const makeCircle=(radius,className)=>{const circle=document.createElementNS(NS,'circle');circle.setAttribute('r',radius);circle.setAttribute('class',className);return circle;};

  function renderSelection(){
    buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
    Object.entries(paths).forEach(([key,{path}])=>path.classList.toggle('is-active',mode==='all'||mode===key));
    caption.textContent=mode==='all'?'Пример связи сайта, CRM, учёта и ИИ.':sceneDefinitions[mode].caption;
    label.textContent=mode==='all'?'заявка':sceneDefinitions[mode].label;
  }
  function rebuildPackets(){
    packetLayer.replaceChildren();
    packets=[];
    const active=mode==='all'?Object.keys(paths):[mode];
    active.forEach((key,routeIndex)=>{
      const {path,length}=paths[key];
      for(let i=0;i<3;i++){
        const group=document.createElementNS(NS,'g');
        const halo=makeCircle(7,'packet-glow');
        const head=makeCircle(2.8,'packet-head');
        const tails=[makeCircle(1.7,'packet-tail'),makeCircle(1.1,'packet-tail')];
        group.append(halo,...tails,head);packetLayer.append(group);
        packets.push({key,path,length,head,halo,tails,offset:i/3+routeIndex*.17,speed:30+routeIndex*3,lastCycle:-1,reverse:i===2});
      }
    });
    renderParticles(0,false);
  }
  function position(circle,point){circle.setAttribute('cx',point.x.toFixed(2));circle.setAttribute('cy',point.y.toFixed(2));}
  function pulseNode(key){
    const node=scene.querySelector(`[data-system="${key}"]`);
    if(!node)return;
    clearTimeout(receivers.get(key));node.classList.add('is-receiving');
    receivers.set(key,setTimeout(()=>node.classList.remove('is-receiving'),900));
  }
  function renderParticles(time,allowPulse=true){
    for(const packet of packets){
      const raw=time*packet.speed/packet.length+packet.offset;
      const cycle=Math.floor(raw);
      let progress=((raw%1)+1)%1;
      if(packet.reverse)progress=1-progress;
      const point=packet.path.getPointAtLength(progress*packet.length);
      position(packet.head,point);position(packet.halo,point);
      packet.tails.forEach((circle,index)=>{const d=progress*packet.length+(packet.reverse?1:-1)*(index+1)*8;position(circle,packet.path.getPointAtLength(Math.max(0,Math.min(packet.length,d))));});
      if(allowPulse&&packet.lastCycle!==-1&&cycle!==packet.lastCycle)pulseNode(sceneDefinitions[packet.key][packet.reverse?'from':'to']);
      packet.lastCycle=cycle;
    }
  }
  function frame(now){
    raf=0;
    if(paused||!onscreen||document.hidden){previousTime=0;return;}
    if(previousTime)elapsed+=Math.min((now-previousTime)/1000,.08);
    previousTime=now;renderParticles(elapsed);
    raf=requestAnimationFrame(frame);
  }
  function syncMotion(){
    cancelAnimationFrame(raf);raf=0;previousTime=0;
    toggle.classList.toggle('is-paused',paused);
    toggle.setAttribute('aria-label',paused?'Включить анимацию':'Приостановить анимацию');
    toggle.setAttribute('aria-pressed',String(paused));
    if(!paused&&onscreen&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{mode=button.dataset.mode;elapsed=0;renderSelection();rebuildPackets();syncMotion();}));
  toggle.addEventListener('click',()=>{paused=!paused;syncMotion();});
  motion.addEventListener('change',event=>{paused=event.matches;syncMotion();});
  document.addEventListener('visibilitychange',syncMotion);
  const observer=new IntersectionObserver(entries=>{onscreen=entries[0].isIntersecting;syncMotion();},{rootMargin:'80px'});
  observer.observe(scene);
  renderSelection();rebuildPackets();syncMotion();
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);observer.disconnect();receivers.forEach(clearTimeout);},{once:true});
});
