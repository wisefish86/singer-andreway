/* Shared responsive page navigation; native scroll snap remains per card. */
window.singerCarousel = function(track, controls, back, forward, dots) {
  const positions=()=>{
    const cards=[...track.children], max=Math.max(0,track.scrollWidth-track.clientWidth);
    if(!cards.length||!track.clientWidth)return [];
    const gap=parseFloat(getComputedStyle(track).columnGap)||0;
    const width=cards[0].getBoundingClientRect().width;
    const visible=Math.max(1,Math.floor((track.clientWidth+gap+1)/(width+gap)));
    const points=[];
    for(let i=0;i<cards.length;i+=visible){
      const x=Math.min(max,cards[i].offsetLeft-cards[0].offsetLeft);
      if(!points.length||x-points[points.length-1]>2)points.push(x);
    }
    if(max-points[points.length-1]>2)points.push(max);
    return points;
  };
  const go=x=>track.scrollTo({left:x,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  const sync=()=>{
    const points=positions(), x=track.scrollLeft;
    controls.hidden=points.length<2;
    if(dots.children.length!==points.length){
      dots.replaceChildren();
      points.forEach((_,i)=>{
        const b=document.createElement('button');b.type='button';b.className='review-dot';
        b.setAttribute('aria-label','Страница '+(i+1));b.addEventListener('click',()=>go(positions()[i]));dots.append(b);
      });
    }
    const current=points.reduce((best,p,i)=>Math.abs(p-x)<Math.abs(points[best]-x)?i:best,0);
    [...dots.children].forEach((b,i)=>b.setAttribute('aria-current',String(i===current)));
    back.disabled=x<2;forward.disabled=x>=track.scrollWidth-track.clientWidth-2;
  };
  const step=direction=>{
    const points=positions(),x=track.scrollLeft;
    const target=direction>0?points.find(p=>p>x+2):points.slice().reverse().find(p=>p<x-2);
    if(target!==undefined)go(target);
  };
  const prev=()=>step(-1),next=()=>step(1);
  back.addEventListener('click',prev);forward.addEventListener('click',next);
  track.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',sync);
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(sync):null;
  observer?.observe(track);
  requestAnimationFrame(sync);
  return {sync,destroy(){observer?.disconnect();window.removeEventListener('resize',sync);track.removeEventListener('scroll',sync);back.removeEventListener('click',prev);forward.removeEventListener('click',next);}};
};
