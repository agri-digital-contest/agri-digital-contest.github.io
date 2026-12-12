// One photographic canvas changes its surrounding whitespace with the scroll.
const spacingStage=document.querySelector('.flow-stage');
const spacingChapters=[...document.querySelectorAll('.flow-chapter')];
// Insets are top/right/bottom/left, as percentages of the viewport.
const spacingFrames={top:[0,0,0,0],season:[14,49,8,0],updates:[14,4,7,4],about:[14,0,7,47],screening:[14,49,8,0],homepage:[14,4,7,4],smart:[14,0,7,7],future:[14,6,7,0],feature:[14,6,7,0],ceremony:[14,0,8,5],partners:[14,4,7,4]};
const spacingLayouts=spacingChapters.map(section=>spacingFrames[section.id]||[14,4,7,4]);
let spacingInsets=[0,0,0,0],spacingQueued=false;
paintHeader=function(){const xLeft=innerWidth*spacingInsets[3]/100,xRight=innerWidth*(1-spacingInsets[1]/100),yTop=innerHeight*spacingInsets[0]/100,yBottom=innerHeight*(1-spacingInsets[2]/100);const onPhoto=(x,y)=>x>xLeft&&x<xRight&&y>yTop&&y<yBottom;const identity=siteHeader.querySelector('.identity'),actions=siteHeader.querySelector('.header-actions');const a=identity.getBoundingClientRect(),b=actions.getBoundingClientRect();identity.classList.toggle('ink-light',!menuPanel.hidden||onPhoto(a.x+a.width/2,a.y+a.height/2));actions.classList.toggle('ink-light',!menuPanel.hidden||onPhoto(b.x+b.width/2,b.y+b.height/2));};
function drawSpacing(){let shape=spacingLayouts[0].slice();for(let i=1;i<spacingChapters.length;i++){const top=spacingChapters[i].getBoundingClientRect().top;let t=Math.max(0,Math.min(1,(innerHeight*.95-top)/(innerHeight*.6)));if(reduce)t=t>.5?1:0;const smooth=t*t*(3-2*t);shape=shape.map((v,j)=>v+(spacingLayouts[i][j]-v)*smooth)}spacingInsets=shape;const labelRect=flowLabel.getBoundingClientRect();flowLabel.classList.toggle('on-photo',labelRect.top>innerHeight*shape[0]/100&&labelRect.bottom<innerHeight*(1-shape[2]/100)&&labelRect.left>innerWidth*shape[3]/100&&labelRect.right<innerWidth*(1-shape[1]/100));spacingStage.style.clipPath='inset('+shape.map(n=>n.toFixed(3)+'%').join(' ')+')';const frameTop=innerHeight*shape[0]/100,frameBottom=innerHeight*(1-shape[2]/100),frameLeft=innerWidth*shape[3]/100,frameRight=innerWidth*(1-shape[1]/100);spacingChapters.filter(el=>!el.matches(".flow-top,.flow-about,.flow-screening,.flow-season")).forEach(el=>{const r=el.getBoundingClientRect();el.style.clipPath="inset("+[Math.max(0,frameTop-r.top),Math.max(0,r.right-frameRight),Math.max(0,r.bottom-frameBottom),Math.max(0,frameLeft-r.left)].map(v=>v.toFixed(2)+"px").join(" ")+")"});paintHeader();spacingQueued=false}
const phoneLayout = matchMedia('(max-width: 767px)');
const phoneMotion = matchMedia('(prefers-reduced-motion: reduce)');
const nativePhoneTimeline = CSS.supports('animation-timeline: view()');

function updateSpacing() {
  if (!phoneLayout.matches) {
    drawSpacing();
    return;
  }

  spacingQueued = false;
  if (phoneMotion.matches || nativePhoneTimeline) return;

  const height = innerHeight;
  const positions = spacingChapters.map(chapter => chapter.getBoundingClientRect().top);
  positions.forEach((top, index) => {
    if (index === 0) return;
    const t = Math.max(0, Math.min(1, (height - top) / (height * .55)));
    const progress = t * t * (3 - 2 * t);
    const offset = (index % 2 ? -1 : 1) * 12 * (1 - progress);
    const style = spacingChapters[index].style;
    const value = offset.toFixed(2) + 'px';
    if (style.getPropertyValue('--phone-slide') !== value) style.setProperty('--phone-slide', value);
  });
}

phoneMotion.addEventListener('change', scheduleSpacing);
function scheduleSpacing(){if(!spacingQueued){spacingQueued=true;requestAnimationFrame(updateSpacing)}}
addEventListener('scroll',scheduleSpacing,{passive:true});addEventListener('resize',scheduleSpacing);addEventListener('pageshow',scheduleSpacing);updateSpacing();

document.fonts.ready.then(()=>{scheduleSpacing();scheduleFlow()});document.querySelectorAll("details").forEach(el=>el.addEventListener("toggle",()=>{scheduleSpacing();scheduleFlow()}));

