// One low-resolution canvas replaces dozens of composited 3D layers.
const canvas=document.querySelector('[data-ambient]');
if(canvas){
  const ctx=canvas.getContext('2d',{alpha:true});
  if(ctx){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let width=0,height=0,raf=0,last=0,elapsed=0,drawn=0;
    function polygon(points,fill,stroke,rounded=false){
      ctx.beginPath();
      if(rounded){
        const between=(a,b)=>[a[0]+(b[0]-a[0])*.08,a[1]+(b[1]-a[1])*.08];
        ctx.moveTo(...between(points[0],points.at(-1)));
        for(let i=0;i<points.length;i++){
          const point=points[i],next=points[(i+1)%points.length];
          ctx.quadraticCurveTo(...point,...between(point,next));
          ctx.lineTo(...between(next,point));
          if(i===points.length-1)break;
        }
      }else{
        ctx.moveTo(...points[0]);
        for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
      }
      ctx.closePath();ctx.fillStyle=fill;ctx.fill();
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.8;ctx.stroke();}
    }
    function draw(){
      ctx.clearRect(0,0,width,height);
      const mobile=width<651;
      const size=mobile?118:190;
      const dx=size*.82,dy=size*.29;
      const columns=Math.ceil(width/(dx*2))+5;
      const rows=Math.ceil(height/(dy*2))+5;
      const t=elapsed/1000;
      for(let row=-rows;row<=rows;row++){
        for(let col=-columns;col<=columns;col++){
          const x=width*.53+(col-row)*dx;
          const baseY=height*.49+(col+row)*dy;
          if(x<-size||x>width+size||baseY<-size||baseY>height+size)continue;
          const wave=Math.sin(t*.85-col*.65-row*.48);
          const lift=(wave+1)*(mobile?9:15);
          const y=baseY-lift;
          const fade=Math.max(0,1-Math.pow((y-height*.5)/(height*.58),2))*Math.max(0,Math.min(1,(y-60)/150));
          // Fainter behind the offer; motion stays visible in the open space.
          ctx.globalAlpha=fade*(mobile?.28:(x<width*.44?.18:.34));
          const halfX=dx-7,halfY=dy-4,depth=3+lift*.12;
          const top=[[x,y-halfY],[x+halfX,y],[x,y+halfY],[x-halfX,y]];
          polygon([[x-halfX,y],[x,y+halfY],[x,y+halfY+depth],[x-halfX,y+depth]],'#e3edf3');
          polygon([[x,y+halfY],[x+halfX,y],[x+halfX,y+depth],[x,y+halfY+depth]],'#d9e8f0');
          polygon(top,wave>.35?'#f0f7fb':'#f7fafc','#e4eef5',true);
        }
      }
      ctx.globalAlpha=1;
    }
    function resize(){
      width=innerWidth;height=innerHeight;
      const ratio=Math.min(devicePixelRatio||1,1.25);
      canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);draw();
    }
    function frame(now){
      raf=0;
      if(document.hidden||reduced.matches){last=0;return;}
      if(last)elapsed+=Math.min(now-last,80);
      last=now;
      if(now-drawn>=1000/30){draw();drawn=now;}
      raf=requestAnimationFrame(frame);
    }
    function sync(){
      cancelAnimationFrame(raf);raf=0;last=0;
      if(!document.hidden&&!reduced.matches)raf=requestAnimationFrame(frame);
      else draw();
    }
    addEventListener('resize',resize,{passive:true});
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',sync);
    addEventListener('pagehide',()=>{cancelAnimationFrame(raf);raf=0;last=0;});
    addEventListener('pageshow',sync);
    resize();sync();
  }
}
