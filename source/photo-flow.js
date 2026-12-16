// Background opacity follows document position directly, with no timed loop.
const flowScenes=[...document.querySelectorAll('[data-scene]')];
const flowLayers=[...document.querySelectorAll('[data-layer]')];
const flowLabel=document.querySelector('.flow-photo-label');
const flowLabels=['','農地の空撮イメージ / 仮写真・掲載校とは無関係','農業機械のイメージ / 仮写真・掲載校とは無関係','学校特集の写真 / 仮配置','現サイト掲載の表彰式写真'];
let flowFrame=false;
const flowStage = document.querySelector('.flow-stage');
let activeFlowScene = -1;

function drawFlow() {
  const height = innerHeight;
  const progress = flowScenes.map((scene, index) => {
    if (index === 0) return 1;
    return Math.max(0, Math.min(1, (height * .95 - scene.getBoundingClientRect().top) / (height * .9)));
  });
  const opacity = progress.map(t => reduce ? (t > .5 ? 1 : 0) : t * t * (3 - 2 * t));
  let current = 0;

  flowLayers.forEach((layer, index) => {
    if (progress[index] > .5) current = index;
    const value = opacity[index].toFixed(4);
    if (layer.style.opacity !== value) layer.style.opacity = value;
  });

  const tint = (opacity[2] * (1 - opacity[3])).toFixed(4);
  if (flowStage.style.getPropertyValue('--smart-tint') !== tint) {
    flowStage.style.setProperty('--smart-tint', tint);
  }
  if (current !== activeFlowScene) {
    flowLabel.textContent = flowLabels[current];
    flowLabel.hidden = !flowLabels[current];
    activeFlowScene = current;
  }
  flowFrame = false;
}
function scheduleFlow(){if(!flowFrame){flowFrame=true;requestAnimationFrame(drawFlow)}}
addEventListener('scroll',scheduleFlow,{passive:true});addEventListener('resize',scheduleFlow);addEventListener('pageshow',scheduleFlow);drawFlow();
