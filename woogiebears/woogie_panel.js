import { loadHDR } from './woogie_env.js';
import { EYE_DEFAULTS } from './woogie_eyes.js';
import { RIG_DEFAULTS } from './woogie_rig.js';
import { Stage, HOME, VIEWS } from './woogie_stage.js';
import { DEFAULTS, LIGHTS } from './woogie_fur.js';
import { PRESETS, POSES } from './woogie_presets.js';
import { VARIATIONS } from './look/variations.js';

// Label, minimum, maximum, step
const sliders = {
  length:['Length',.05,1.1,.005], lengthVar:['Length variation',0,1,.01],
  hairs:['Density',30000,260000,1000], thickness:['Thickness',.1,3,.01],
  under:['Undercoat',0,1,.01], underLength:['Undercoat length',.01,1,.01],
  headFluff:['Head fluff',0,1,.01], tailFluff:['Tail fluff',0,1,.01],
  clump:['Clumping',0,1,.01], clumpSize:['Clump size',.04,.3,.005],
  fineClump:['Fine clumping',0,1,.01], curl:['Curl',0,1.5,.01],
  curlFreq:['Curl frequency',.1,6,.05], frizz:['Frizz',0,1,.005],
  messy:['Messiness',0,1,.01], stand:['Stand up',0,1,.01],
  comb:['Comb direction',-1,1,.01], swirl:['Swirl',-1,1,.01],
  droop:['Gravity',0,1,.01], loft:['Loft',0,1,.01],
  flyaway:['Flyaways',0,.3,.001], splay:['Splay',0,1,.01],
  radius:['Radius',.15,.75,.005], segments:['Segments',0,30,1],
  segmentDepth:['Segment depth',0,.8,.01],
  band:['Band strength',0,1,.01], bandStart:['Band start',0,1,.01],
  bandEnd:['Band end',0,1,.01], bandSoft:['Soft edges',.001,.5,.001],
  colorVar:['Colour variation',0,1,.01], grey:['Grey hairs',0,1,.0001],
  shine:['Shine',0,4,.01], roughness:['Roughness',.05,1,.01],
  glow:['Glow through',0,3,.01], shadow:['Shadow depth',0,3,.01]
};
// sliders whose small values matter most get more room at the low end
const curve = {length:1.7, thickness:1.6, hairs:1.5, grey:4, flyaway:2, bandSoft:2, clumpSize:1.3, roughness:1.3};

Object.assign(sliders,{
 eyeSize:['Size',.05,.4,.005],eyeSpacing:['Spacing',5,80,1],eyeHeight:['Height',-40,80,1],
 eyeSink:['Sink',-.5,1,.01],eyeMismatch:['Mismatch',0,1,.01],fringe:['Fringe',0,1,.01],wobble:['Wobble',0,.3,.005],
 wobbleSize:['Wave size',.5,5,.01],wobbleSpeed:['Wave speed',0,3,.01],
 pupil:['Pupil',.1,1.3,.01],pupilTall:['Pupil height',.6,1.6,.01],
 glint:['Glint',0,.7,.01],glint2:['Glint 2',0,.5,.01],glintTurn:['Glint angle',-180,180,1],
 outline:['Outline',0,.4,.005],look:['Look',0,1,.01],crossEye:['Cross eyes',-30,30,1],blink:['Blinks/min',0,40,1],
 strength:['Strength',0,1,.01],falloff:['Falloff',.2,4,.01],reach:['Reach',0,1,.01],
 delay:['Delay',0,1,.01],stiffness:['Spring Hz',.4,8,.01],damping:['Damping',.05,1.5,.01],
 bendLimit:['Bend limit',5,45,1],wiggle:['Wiggle',0,1,.01],wiggleSpeed:['Wiggle rate',0,3,.01],
 breathe:['Breathe',0,1,.01],poke:['Poke',0,2,.01],dolly:['Dolly zoom',0,1,.01],furLag:['Fur lag',0,2,.01],wind:['Wind',0,1,.01]
});
const groups = {
 Fuzz:'length lengthVar hairs thickness under underLength headFluff tailFluff radius segments segmentDepth',
 Groom:'clump clumpSize fineClump curl curlFreq frizz messy stand comb swirl droop loft flyaway splay',
 Colour:'colorRoot colorTip colorBand band bandStart bandEnd bandSoft gradRoot gradMix colorVar grey',
 Eyes:'eyeSize eyeSpacing eyeHeight eyeSink fringe eyeMismatch wobble wobbleSize wobbleSpeed pupil pupilTall glint glint2 glintTurn outline look crossEye blink eyeWhite eyePupil',
 Follow:'strength falloff reach delay stiffness damping bendLimit wiggle wiggleSpeed breathe furLag wind poke dolly',
 Light:'shine roughness glow shadow',
 View:'zoom wide fish macro track'
};
const looks={Apple:{pupil:1.02,glint:.36,glint2:.17},Ring:EYE_DEFAULTS,Beady:{pupil:.35,glint:.3,glint2:0},Sleepy:{pupil:.8,pupilTall:.7,blink:24}};
const feels={Loose:{stiffness:3.15,damping:.32},Firm:{stiffness:6,damping:.65},Lazy:{stiffness:1.1,damping:.7,delay:.6},Jelly:{stiffness:2.2,damping:.18}};
Object.assign(sliders,{gradRoot:['Dark roots',0,1,.01],gradMix:['Mix',0,.5,.01],zoom:['Closer',.7,6,.01],wide:['Wide lens',0,1,.01],fish:['Fisheye',0,1,.01],macro:['Macro blur',0,1,.01],track:['Track head',0,1,.01]});
curve.zoom=1.8;
const ENVS={'Misty pines':'env/misty_pines_1k.hdr'};   // real places: name, .hdr file (2:1 panorama)
const OPEN='Waist up';   // the camera the page opens with
const colours={colorRoot:'Roots',colorTip:'Tips',colorBand:'Band colour',eyeWhite:'White',eyePupil:'Pupil colour'};
const short={glow:'Glow',lengthVar:'Length var.',underLength:'Under length',segmentDepth:'Groove depth',fineClump:'Fine clump',curlFreq:'Curl rate',comb:'Comb',colorVar:'Colour var.',shadow:'Shadow'};
const key='woogiebears.v2';
const $ = selector => document.querySelector(selector);
const element = (parent, tag, text='') => {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
};
function base(coat, variation) {
  return {...DEFAULTS, ...PRESETS[coat], ...VARIATIONS[coat][variation]};
}
function restore(qualities) {
  let data;
  try { data = JSON.parse(localStorage.getItem(key)); } catch {}
  const pick = (field, choices, fallback) =>
    Object.keys(choices).includes(data?.[field]) ? data[field] : fallback;
  const coat = pick('coat', PRESETS, 'Shaggy');
  const variation = pick('variation', VARIATIONS[coat], 'Plain');
  const settings = base(coat, variation);
  const eyes={...EYE_DEFAULTS}, rig={...RIG_DEFAULTS}, o=VIEWS[OPEN], cam={zoom:o.zoom,wide:o.wide,fish:o.fish,macro:o.macro,track:o.track};
  for (const [field,values] of Object.entries({settings,eyes,rig,...(data?.opens===OPEN?{cam}:{})})) for (const k of Object.keys(values)) {
    const value = data?.[field]?.[k];
    if ((k==='eyes'||k==='follow') && (value===0||value===1)) values[k]=value;
    const spec = sliders[k];
    if (spec && Number.isFinite(value) && value >= spec[1] && value <= spec[2]
        && (k !== 'segments' && k !== 'hairs' || Number.isInteger(value))) values[k] = value;
    // Non-editable taper and skin always come from the selected look.
    if (colours[k] && typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value)) values[k] = value;
  }
  const g=data?.settings||{}, stops=g.gradStops;
  if(Array.isArray(stops)&&stops.length>1&&stops.length<=12&&stops.every(q=>Array.isArray(q)&&q[0]>=0&&q[0]<=1&&/^#[a-f0-9]{6}$/i.test(q[1]))) settings.gradStops=stops;
  for(const k of ['grad','gradAlong']) if(g[k]===0||g[k]===1) settings[k]=g[k];
  return {back:['Paper','Black','Place'].includes(data?.back)?data.back:'Black', turn:data?.turn>=-180&&data.turn<=180?+data.turn:0, opens:OPEN, coat, variation, settings, eyes, rig, cam, light:pick('light',{...LIGHTS,...ENVS},'Studio'),
    pose:pick('pose',POSES,'Stand'), quality:pick('quality',qualities,'Auto')};
}

// the same slider for mouse, finger and pen: press anywhere on it and it follows, also when the finger wanders off the line
function slide(range){
  const to=e=>{const r=range.getBoundingClientRect(),k=Math.min(1,Math.max(0,(e.clientX-r.left-16)/(r.width-32)));range.value=+range.min+k*(range.max-range.min);range.dispatchEvent(new Event('input',{bubbles:true}))};
  let id=null;
  range.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();range.focus({preventScroll:true});id=e.pointerId;range.setPointerCapture(id);to(e)});
  range.addEventListener('pointermove',e=>{if(e.pointerId===id)to(e)});
  for(const n of ['pointerup','pointercancel']) range.addEventListener(n,()=>id=null);
}
// colour ramp: tap the bar for a new colour, drag to move, pull it off the bar (or Remove) to delete
const ramps={Sunset:[[0,'#2b1a4f'],[.35,'#c2356b'],[.7,'#f08a3c'],[1,'#ffc98a']],Woolly:[[.28,'#15100e'],[.33,'#b5501b'],[.67,'#b5501b'],[.72,'#15100e']],Mint:[[0,'#0f3d3a'],[.5,'#3fae8f'],[1,'#e9f5d8']]};
function gradient(state,apply){
  const top=$('#grad'), bar=$('#ramp'), edit=$('#stop'); let at=0, drag=null;
  const S=()=>state.settings, clamp=x=>Math.min(1,Math.max(0,x));
  const copy=q=>q.map(a=>[...a]), sorted=()=>copy(S().gradStops).sort((a,b)=>a[0]-b[0]);
  const css=q=>'linear-gradient(90deg,'+q.map(a=>a[1]+' '+a[0]*100+'%').join(',')+')';
  function put(part){ Object.assign(state.settings,part); apply(part); draw(); }
  const stops=(q,pick)=>{ at=pick; put({gradStops:q}); };
  function colourAt(x){ const q=sorted(); let i=0; while(i<q.length-2&&x>q[i+1][0]) i++; const a=q[i],b=q[i+1],f=clamp((x-a[0])/Math.max(1e-5,b[0]-a[0]));
    return '#'+[1,3,5].map(k=>Math.round(parseInt(a[1].slice(k,k+2),16)*(1-f)+parseInt(b[1].slice(k,k+2),16)*f).toString(16).padStart(2,'0')).join(''); }
  const mode=element(top,'button'), along=element(top,'button');
  mode.onclick=()=>put({grad:+!S().grad});
  along.onclick=()=>put({gradAlong:+!S().gradAlong});
  const flip=element(top,'button','Flip'); flip.onclick=()=>stops(copy(S().gradStops).map(a=>[+(1-a[0]).toFixed(3),a[1]]),at);
  for(const n in ramps){ const b=element(top,'button',n); b.onclick=()=>{at=0;put({grad:1,gradStops:copy(ramps[n])})}; b.style.borderBottom='5px solid'; b.style.borderImage=css(ramps[n])+' 1'; }
  const swatch=element(edit,'label','Colour'), chip=element(swatch,'i'), picker=element(swatch,'input'); picker.type='color'; picker.setAttribute('aria-label','Colour of this stop');
  picker.oninput=()=>{const q=copy(S().gradStops);q[at][1]=picker.value;stops(q,at)};
  const place=element(edit,'input'); Object.assign(place,{type:'number',min:0,max:100,step:1}); place.setAttribute('aria-label','Place, percent from the tail');
  place.onchange=()=>{const q=copy(S().gradStops);if(Number.isFinite(place.valueAsNumber))q[at][0]=clamp(place.valueAsNumber/100);stops(q,at)};
  const out=element(edit,'button','Remove'); const remove=()=>{const q=copy(S().gradStops);if(q.length>2){q.splice(at,1);stops(q,Math.min(at,q.length-1))}}; out.onclick=remove;
  const xOf=e=>{const r=bar.getBoundingClientRect();return +clamp((e.clientX-r.left-16)/(r.width-32)).toFixed(3)};
  bar.onpointerdown=e=>{ if(e.button) return; e.preventDefault(); bar.setPointerCapture(e.pointerId);
    const q=copy(S().gradStops), r=bar.getBoundingClientRect(), x=e.clientX-r.left-16, w=r.width-32; let near=-1, best=20;
    q.forEach((a,i)=>{const d=Math.abs(a[0]*w-x);if(d<best){best=d;near=i}});
    if(near<0){ if(q.length>=12) return; q.push([xOf(e),colourAt(xOf(e))]); near=q.length-1; }
    drag={id:e.pointerId,off:false}; stops(q,near); bar.children[at]?.focus({preventScroll:true}); };
  bar.onpointermove=e=>{ if(drag?.id!==e.pointerId) return; const r=bar.getBoundingClientRect(), q=copy(S().gradStops);
    drag.off=q.length>2&&(e.clientY<r.top-45||e.clientY>r.bottom+45); q[at][0]=xOf(e); stops(q,at); };
  bar.onpointerup=bar.onpointercancel=e=>{ if(!drag) return; const off=drag.off&&e.type==='pointerup'; drag=null; off?remove():draw(); };
  bar.onkeydown=e=>{ const way={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key], q=copy(S().gradStops), i=[...bar.children].indexOf(e.target); if(i<0) return; at=i;
    if(way){e.preventDefault();q[i][0]=+clamp(q[i][0]+way*(e.shiftKey?.1:.01)).toFixed(3);stops(q,i)} else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove();bar.children[at]?.focus()} };
  function draw(){
    const s=S(), q=s.gradStops; at=Math.min(at,q.length-1);
    mode.textContent=s.grad?'Gradient on':'Gradient off'; mode.setAttribute('aria-pressed',!!s.grad); along.textContent=s.gradAlong?'Root to tip':'Tail to head'; along.title='Runs along the body, or along every hair';
    bar.hidden=edit.hidden=along.hidden=flip.hidden=!s.grad; if(!s.grad) return;
    bar.style.setProperty('--ramp','linear-gradient(90deg,'+sorted().map(a=>a[1]+' calc(16px + (100% - 32px)*'+a[0]+')').join(',')+')');
    while(bar.children.length<q.length){const b=element(bar,'button');b.onfocus=()=>{const i=[...bar.children].indexOf(b);if(i!==at){at=i;draw()}}} while(bar.children.length>q.length) bar.lastChild.remove();
    q.forEach((a,i)=>{const b=bar.children[i];b.style.setProperty('--x',a[0]);b.style.setProperty('--c',a[1]);b.classList.toggle('on',i===at);b.classList.toggle('off',!!(drag?.off&&i===at));b.setAttribute('aria-label','Colour '+a[1]+' at '+Math.round(a[0]*100)+' percent')});
    chip.style.background=picker.value=q[at][1]; place.value=Math.round(q[at][0]*100); out.disabled=q.length<3;
  }
  return {draw};
}

function panel(stage) {
  const qualities = {Auto:stage.quality, High:1, Medium:.5, Low:.25};
  const state = restore(qualities);
  const save = () => {
    for(const k in state.cam) state.cam[k]=stage.home[k];
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  };
  const sync = {};
  function choices(id, names, action) {
    const row = $('#'+id);
    row.replaceChildren();
    for (const name of names) {
      const button = element(row,'button',name);
      button.onclick = () => { action(name); save(); };
    }
    sync[id] = active => {
      for (const b of row.children) b.setAttribute('aria-pressed', b.textContent === active);
    };
  }

  const envs={};
  async function light(name, keep) {   // keep = leave the backdrop as saved
    state.light=name;
    if(ENVS[name]){
      try{
        const e=await (envs[name] ||= loadHDR(ENVS[name]));
        if(state.light!==name) return;
        stage.fur.setEnv(e,state.turn); stage.setLight('Studio'); back(keep?state.back:'Place');
      }catch(err){ console.warn(err); delete envs[name]; return light('Studio'); }
    }else{ stage.fur.setEnv(null); stage.setLight(name); back(state.back); }
    save();
    sync.lights(name);
  }
  let view = OPEN;
  function back(name) {
    if(name==='Place'&&!stage.fur.env) name='Black';
    state.back=name; stage.fur.setBack(name); stage.touch(); sync.backs(name);
    for(const b of $('#backs').children) if(b.textContent==='Place') b.hidden=!stage.fur.env;
    $('#turn').hidden=active!=='Light'||!stage.fur.env;
  }
  function frame(name) {
    view = name;
    stage.setShot(VIEWS[name]);
    sync.views(name);
    if(active==='View') refresh();
  }
  function pose(name) {
    state.pose = name;
    stage.setPose(name);
    sync.poses(name);
  }
  function quality(name) {
    state.quality = name;
    stage.quality = qualities[name];
    stage.touch();
    sync.quality(name);
  }

  let pending = {}, timer, last = -Infinity;
  function flush() {
    timer = undefined;
    last = performance.now();
    stage.set(pending);
    pending = {};
  }
  function edit(k, value) {

    values()[k]=value;
    if (active==='Eyes') stage.setEyes({[k]:value});
    else if (active==='Follow') stage.setRig({[k]:value});
    else if (active==='View') {stage.setView({[k]:value});sync.views('')}
    else if (['clumpSize','radius','hairs'].includes(k)) {
      pending[k] = value;
      timer ??= setTimeout(flush, Math.max(0, Math.ceil(last + 120 - performance.now())));
    } else stage.set({[k]:value});
    refresh(); save();
  }
  function look(variation, settings = {...base(state.coat, variation), gradStops:state.settings.gradStops, gradAlong:state.settings.gradAlong}) {   // a new coat switches the gradient off but keeps it
    clearTimeout(timer);
    timer = undefined;
    pending = {};
    state.variation = variation;
    state.settings = settings;
    stage.setPreset(state.coat);
    stage.set(settings);
    sync.coat(state.coat);
    sync.variants(variation);

  }
  function coat(name) {
    state.coat = name;
    choices('variants',['Plain',...Object.keys(VARIATIONS[name])],look);
    look('Plain');
  }
  choices('coat',Object.keys(PRESETS),coat);
  choices('variants',['Plain',...Object.keys(VARIATIONS[state.coat])],look);
  choices('lights',[...Object.keys(LIGHTS),...Object.keys(ENVS)],n=>light(n));
  choices('backs',['Black','Paper','Place'],back);
  choices('poses',Object.keys(POSES),pose);
  choices('views',Object.keys(VIEWS),frame);
  choices('quality',Object.keys(qualities),quality);


  const sheet=$('aside'), dock=$('nav'), wake=$('#wake'), grid=$('.grid'), field=$('.field');
  const phone=matchMedia('(max-width:760px) and (orientation:portrait)');
  let tuned=false;
  $('#tune button').onclick=e=>{tuned=!tuned;e.target.textContent=tuned?'Less':'Fine tune the camera';open('View')};
  slide($('#turn'));
  $('#turn').oninput=e=>{state.turn=+e.target.value;stage.fur.setEnv(stage.fur.env,state.turn);stage.touch();save()};
  let active='', selected='', cancelHold=()=>{};
  const values=()=>active==='Eyes'?state.eyes:active==='Follow'?state.rig:active==='View'?stage.home:state.settings;
  function inset(){
    stage.setInset(0,active && phone.matches ? innerHeight-sheet.offsetTop : 0);
  }
  new ResizeObserver(inset).observe(sheet);
  window.addEventListener('resize',inset);
  const icons={
    Coat:'M3 9l4-5h3a2 2 0 004 0h3l4 5-4 3-1-1v9H8v-9l-1 1z',
    Fuzz:'M4 17Q1 12 6 10Q4 4 10 6Q14 1 17 8Q23 8 20 14Q23 20 15 19Q11 23 8 18Z',
    Groom:'M3 14L15 2l4 4L7 18zM8 17l3 3m0-6 3 3m0-6 3 3m0-6 3 3',
    Colour:'M12 3Q3 3 3 12T12 21Q16 21 14 17T18 14Q24 13 20 7Q17 3 12 3ZM8 10h.5M12 7h.5M16 9h.5M7 14h.5',
    Eyes:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 11-6 0 3 3 0 016 0',
    Follow:'M5 3l15 9-7 1-3 7zM3 12v2m1 3 1 2m2 2h1',
    Light:'M17 12a5 5 0 11-10 0 5 5 0 0110 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    View:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M16 12a4 4 0 11-8 0 4 4 0 018 0'
  };
  const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
  for(const [name,d] of Object.entries(icons)){
    const b=element(dock,'button');
    b.innerHTML=icon(d)+name;
    b.onclick=()=>open(active===name?'':name);
  }
  const full=element(dock,'button'), root=document.documentElement, now=()=>document.fullscreenElement||document.webkitFullscreenElement;
  const ask=root.requestFullscreen||root.webkitRequestFullscreen;
  function toggleFull(){
    if(now()) return (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    const no=()=>say(navigator.standalone||matchMedia('(display-mode:standalone)').matches?'Already full screen':ask?'This window does not allow full screen':'For full screen on iPhone: Share, then Add to Home Screen');
    try{ ask?ask.call(root)?.catch?.(no):no(); }catch{ no(); }
  }
  const paintFull=()=>{full.innerHTML=icon(now()?'M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')+(now()?'Exit':'Full');full.title=(now()?'Leave full screen':'Full screen')+' (F)'};
  paintFull(); full.onclick=toggleFull;
  for(const n of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(n,paintFull);
  document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input[type=number]'))toggleFull()});
  function say(text){const h=$('#hint');h.textContent=text;h.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>h.hidden=true,6000)}
  wake.innerHTML=icon('M4 7h5m4 0h7M4 17h9m4 0h3M9 4v6m8 4v6');
  function quick(id,flag,presets,data,apply){
    const row=$('#'+id), toggle=element(row,'button');
    function update(){
      toggle.textContent=data[flag]?'On':'Off';
      toggle.setAttribute('aria-pressed',!!data[flag]);
      refresh(); save();
    }
    toggle.onclick=()=>{data[flag]=+!data[flag];apply({[flag]:data[flag]});update()};
    for(const [name,preset] of Object.entries(presets)){
      element(row,'button',name).onclick=()=>{
        const part={...preset,[flag]:1};
        Object.assign(data,part);apply(part);update();
      };
    }
    sync[id]=update;
  }
  const ramp=gradient(state,part=>{stage.set(part);refresh();save()});
  quick('looks','eyes',looks,state.eyes,p=>stage.setEyes(p));
  quick('feels','follow',feels,state.rig,p=>stage.setRig(p));
  function open(name){
    if(sheet.contains(document.activeElement)) document.activeElement.blur();
    cancelHold();
    active=name;
    sheet.inert=!name;
    for(const b of dock.children) b.setAttribute('aria-pressed',b.textContent===name);
    if(!name){sheet.classList.add('away');inset();return}
    sheet.className=name;
    sheet.setAttribute('aria-label',name);
    const rows={Colour:'grad ramp stop',Coat:'coat variants',Light:'lights backs turn',Eyes:'looks',Follow:'feels',View:'views poses actions tune'+(tuned?' quality stats':'')};
    for(const row of sheet.querySelectorAll('[id]')) if(row.parentElement===sheet) row.hidden=!(rows[name]||'').split(' ').includes(row.id);
    grid.replaceChildren();field.replaceChildren();selected='';
    if(name!=='View'||tuned) for(const k of groups[name]?.split(' ')||[]) chip(k);
    if(name==='Light') back(state.back);
    if(name==='Eyes') sync.looks();
    else if(name==='Follow') sync.feels();
    else refresh();
    if(name==='Colour') ramp.draw();
    inset();
  }
  function chip(k){
    const color=colours[k], b=element(grid,color?'label':'button',color||short[k]||sliders[k][0]);
    b.dataset.key=k;
    b.title=(color||sliders[k][0])+' (double tap to reset)';
    let lastTap=-Infinity;
    function doubleTap(e){
      const now=performance.now();
      if(e.detail && now-lastTap<375){reset();lastTap=-Infinity;return true}
      lastTap=now;return false;
    }
    if(color){
      const swatch=element(b,'i'), picker=element(b,'input');
      picker.type='color';
      b.onclick=e=>{if(doubleTap(e)) e.preventDefault()};
      picker.oninput=()=>edit(k,picker.value);
      b.paint=v=>{swatch.style.background=v;picker.value=v};
      sync[k]=b.paint;
    }else{
      const value=element(b,'b');
      b.paint=v=>value.textContent=v;
      b.onclick=e=>{choose(k);doubleTap(e)};
    }
    function reset(){
      const defaults=active==='Eyes'?EYE_DEFAULTS:active==='Follow'?RIG_DEFAULTS:active==='View'?VIEWS[OPEN]:base(state.coat,state.variation);
      edit(k,defaults[k]);
    }
    b.ondblclick=e=>{if(lastTap!==-Infinity)reset()};
  }
  function refresh(){
    const v=values();
    const enabled={curlFreq:v.curl,segmentDepth:v.segments,colorBand:v.band,bandStart:v.band,bandEnd:v.band,bandSoft:v.band,gradRoot:v.grad&&!v.gradAlong,gradMix:v.grad,
      clumpSize:v.clump||v.splay,underLength:v.under,wobbleSize:v.wobble,wobbleSpeed:v.wobble,wiggleSpeed:v.wiggle,
      dolly:v.poke,falloff:v.follow,reach:v.follow,delay:v.follow,stiffness:v.follow,damping:v.follow};
    for(const b of grid.children){
      const k=b.dataset.key;
      b.hidden=(active==='Eyes'&&!v.eyes)||(v.grad&&/^(color(Root|Tip|Band)|band.*)$/.test(k))||(k in enabled&&!enabled[k]);
      b.paint(v[k]);
    }
    const visible=[...grid.querySelectorAll('button:not([hidden])')].map(b=>b.dataset.key);
    grid.hidden=field.hidden=!visible.length;
    if(!visible.includes(selected)) choose(visible[0]||'');
    else if(selected) sync[selected](v[selected]);
  }
  function choose(k){
    cancelHold();
    selected=k;
    field.replaceChildren();
    for(const b of grid.querySelectorAll('button')) b.setAttribute('aria-pressed',b.dataset.key===k);
    if(!k)return;
    const row=field,[name,min,max,step]=sliders[k];
    const number = element(row,'input'), minus = element(row,'button','−'), range = element(row,'input'), plus = element(row,'button','+');
    const bend = curve[k] || 1, digits = (String(step).split('.')[1] || '').length;
    const tidy = v => +Math.min(max,Math.max(min,Math.round(v/step)*step)).toFixed(digits);
    Object.assign(range,{type:'range',id:k,min:0,max:1000,step:1});
    Object.assign(number,{type:'number',min,max,step});
    range.setAttribute('aria-label',name);
    number.setAttribute('aria-label',name+' value');
    minus.setAttribute('aria-label','Decrease '+name);
    plus.setAttribute('aria-label','Increase '+name);
    sync[k] = value => {
      range.value = 1000*Math.pow((value-min)/(max-min),1/bend);
      number.value = value;
      range.setAttribute('aria-valuetext',value);
      range.style.setProperty('--at',range.value/10+'%');
    };
    const nudge = steps => edit(k,tidy(values()[k]+steps*step));
    range.oninput = () => edit(k,tidy(min+(max-min)*Math.pow(range.value/1000,bend)));
    slide(range);
    range.onkeydown = e => {                     // arrows: one step, with Shift ten
      const way = {ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];
      if (way) { e.preventDefault(); nudge(way*(e.shiftKey?10:1)); }
    };
    const stops=[]; cancelHold=()=>stops.forEach(stop=>stop());
    for (const [button,way] of [[minus,-1],[plus,1]]) {   // tap: one step. Hold: keeps going, faster and faster
      let hold, stop = () => clearTimeout(hold);
      stops.push(stop);
      button.onpointerdown = e => {
        if (e.button) return;
        button.setPointerCapture(e.pointerId);
        let n = 0; nudge(way); stop();
        const again = () => { n++; nudge(way*(n>45?10:n>18?4:1)); hold = setTimeout(again,55); };
        hold = setTimeout(again,350);
      };
      button.onpointerup = button.onpointercancel = button.onlostpointercapture = stop;
      button.oncontextmenu = e => e.preventDefault();
      button.onclick = e => { if (!e.detail) nudge(way); };   // keyboard
    }
    number.onchange = () => Number.isFinite(number.valueAsNumber) ? edit(k,tidy(number.valueAsNumber)) : sync[k](values()[k]);
    sync[k](values()[k]);
    number.onfocus = () => number.select();
    number.onkeydown = e => { if (e.key === 'Enter') number.blur(); };
  }

  let idle=performance.now(), keyboard=false;
  const held=new Set();
  function activity(){
    idle=performance.now();
    dock.classList.remove('away');wake.classList.add('away');
  }
  wake.onclick=activity;
  const control=t=>t.closest?.('nav,aside,#wake');
  document.addEventListener('pointerdown',e=>{
    keyboard=false;
    if(control(e.target)){held.add(e.pointerId);activity()}
  },true);
  for(const type of ['pointerup','pointercancel']) document.addEventListener(type,e=>{
    if(held.delete(e.pointerId)) activity();
  },true);
  window.addEventListener('blur',()=>{held.clear();cancelHold()});
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse' && (e.clientY>innerHeight-28||control(e.target))) activity();
  });
  document.addEventListener('keydown',e=>{
    keyboard=true;
    if(e.key==='Tab'||control(e.target)) activity();
    if(e.key==='Escape'&&active){dock.querySelector('[aria-pressed=true]').focus();open('')}
  });
  document.addEventListener('input',activity);
  setInterval(()=>{
    const f=document.activeElement;
    if(held.size||control(f)&&(keyboard||f.matches('input[type=number],input[type=color]'))||
       matchMedia('(hover:hover)').matches && document.querySelector('nav:hover,aside:hover')){
      idle=performance.now();return;
    }
    const elapsed=performance.now()-idle;
    if(active&&elapsed>=5000) open('');
    if(elapsed>=8000){dock.classList.add('away');wake.classList.remove('away')}
  },100);
  const hint=$('#hint');
  try{
    if(!localStorage.getItem(key+'.hint')){
      hint.textContent=matchMedia('(pointer:coarse)').matches?'One finger leads him, a tap pokes him, two fingers turn and zoom. It drifts back by itself':'He follows the mouse. Poke him. Drag to turn, wheel to zoom. It drifts back by itself';
      hint.hidden=false;
      setTimeout(()=>hint.hidden=true,6000);
      localStorage.setItem(key+'.hint','1');
    }
  }catch{}
  dock.addEventListener('click',e=>{if(!full.contains(e.target))hint.hidden=true});
  $('#reset').onclick=()=>{
    coat('Shaggy');
    Object.assign(state.eyes,EYE_DEFAULTS);Object.assign(state.rig,RIG_DEFAULTS);
    stage.setEyes(state.eyes);stage.setRig(state.rig);
    state.back='Black';state.turn=0;$('#turn').value=0;light('Studio');pose('Stand');frame(OPEN);quality('Auto');save();
  };
  $('#save').onclick = () => {
    const link = document.createElement('a');
    link.download = 'Woogiebears-'+state.coat+'.png';
    link.href = $('#stage canvas').toDataURL('image/png');
    link.click();
  };
  const stats = $('#stats');
  stage.onframe = ({hairs,fps,moving,samples,still}) => {
    const status = Math.round(fps)+' fps';
    stats.textContent = hairs.toLocaleString()+' hairs · '+status;
  };
  stage.onview=()=>{if(active==='View') requestAnimationFrame(refresh);clearTimeout(save.t);save.t=setTimeout(save,400)};
  const startCam={...state.cam};
  open('');
  stage.setEyes(state.eyes);stage.setRig(state.rig);
  look(state.variation,state.settings);
  $('#turn').value=state.turn; light(state.light,true);
  pose(state.pose);
  quality(state.quality);
  stage.setView(startCam);
  sync.views(Object.keys(VIEWS).find(n=>Object.keys(startCam).every(k=>VIEWS[n][k]===startCam[k]))||'');
  save();
}

let stage;
try { stage = new Stage($('#stage')); }
catch (error) {
  console.error(error);
  document.body.replaceChildren();
  element(document.body,'p','Woogiebears needs WebGL 2 and floating-point render targets to draw the fur.');
}
if (stage) { panel(stage); if (location.search === '?debug') { window.S = stage; const f = stage.onframe; stage.onframe = x => { window.F = x; f(x); }; } }
