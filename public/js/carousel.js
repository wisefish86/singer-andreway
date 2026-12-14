/* Shared responsive page navigation; native scroll snap remains per card. */
window.singerCarousel = function(track, controls, back, forward, dots) {
  const positions=()=>{
    const cards=[...track.children], max=Math.max(0,track.scrollWidth-track.clientWidth);
    if(!cards.length||!track.clientWidth)return [];
    const style=getComputedStyle(track);
    const gap=parseFloat(style.columnGap)||0;
    const available=track.clientWidth-(parseFloat(style.paddingLeft)||0)-(parseFloat(style.paddingRight)||0);
    const width=cards[0].getBoundingClientRect().width;
    const visible=Math.max(1,Math.floor((available+gap+1)/(width+gap)));
    const points=[];
    for(let i=0;i<cards.length;i+=visible){
      const x=Math.max(0,Math.min(max,track.scrollLeft+cards[i].getBoundingClientRect().left-track.getBoundingClientRect().left-track.clientLeft-(parseFloat(style.scrollPaddingLeft)||0)-(parseFloat(getComputedStyle(cards[i]).scrollMarginLeft)||0)));
      if(!points.length||x-points[points.length-1]>2)points.push(x);
    }
    if(max-points[points.length-1]>2)points.push(max);
    return points;
  };
  let pending=null;
  const go=x=>{if(!Number.isFinite(x))return;pending=x;track.scrollTo({left:x,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
  const clearPending=()=>{pending=null;};
  track.addEventListener('pointerdown',clearPending,{passive:true});
  track.addEventListener('wheel',clearPending,{passive:true});
  track.addEventListener('scrollend',clearPending);
  const sync=()=>{
    const points=positions(), x=track.scrollLeft;
    controls.hidden=points.length<2;
    const current=points.reduce((best,p,i)=>Math.abs(p-x)<Math.abs(points[best]-x)?i:best,0);
    if(points.length>5){
      const label=(current+1)+' / '+points.length;
      if(dots.dataset.mode!=='count'||dots.textContent!==label){dots.textContent=label;dots.dataset.mode='count';}
    }else{
      if(dots.dataset.mode!=='dots'||dots.children.length!==points.length){
        dots.replaceChildren();dots.dataset.mode='dots';
        points.forEach((_,i)=>{
          const b=document.createElement('button');b.type='button';b.className='review-dot';
          b.setAttribute('aria-label','Страница '+(i+1));b.addEventListener('click',()=>go(positions()[i]));dots.append(b);
        });
      }
      [...dots.children].forEach((b,i)=>b.setAttribute('aria-current',String(i===current)));
    }
    back.disabled=x<2;forward.disabled=x>=track.scrollWidth-track.clientWidth-2;
  };
  const step=direction=>{
    const points=positions(),x=pending??track.scrollLeft;
    if(!points.length)return;
    const current=points.reduce((best,p,i)=>Math.abs(p-x)<Math.abs(points[best]-x)?i:best,0);
    const target=points[current+direction];
    if(target!==undefined)go(target);
  };
  const prev=()=>step(-1),next=()=>step(1);
  back.addEventListener('click',prev);forward.addEventListener('click',next);
  track.addEventListener('scroll',sync,{passive:true});window.addEventListener('resize',sync);
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(sync):null;
  observer?.observe(track);
  requestAnimationFrame(sync);
  return {sync,destroy(){observer?.disconnect();track.removeEventListener('pointerdown',clearPending);track.removeEventListener('wheel',clearPending);track.removeEventListener('scrollend',clearPending);window.removeEventListener('resize',sync);track.removeEventListener('scroll',sync);back.removeEventListener('click',prev);forward.removeEventListener('click',next);}};
};
