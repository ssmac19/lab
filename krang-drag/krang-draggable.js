var KrangDraggable=(()=>{var j=Object.defineProperty;var Ct=Object.getOwnPropertyDescriptor;var St=Object.getOwnPropertyNames;var Lt=Object.prototype.hasOwnProperty;var Mt=(s,t)=>{for(var e in t)j(s,e,{get:t[e],enumerable:!0})},zt=(s,t,e,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let n of St(t))!Lt.call(s,n)&&n!==e&&j(s,n,{get:()=>t[n],enumerable:!(i=Ct(t,n))||i.enumerable});return s};var Ft=s=>zt(j({},"__esModule",{value:!0}),s);var Xt={};Mt(Xt,{DEFAULTS:()=>E,buildSnippet:()=>U,loadEngine:()=>xt,loadSaved:()=>bt,mount:()=>yt,mountAll:()=>ot,readAttrs:()=>G,saveToSite:()=>vt});var Dt="https://media.smacadams.com/webExpergies/krang_draggable/krang-draggable.js?v=10",J="https://media.smacadams.com/webExpergies/krang/krang-field.js?v=6",X="https://krang-save.stevemacadams.workers.dev",E={id:"",count:1,size:420,bp:{479:{size:180}},style:"toon",arms:"hose",bpm:112,pin:"screen",start:"bottom-right",throw:!0,bounce:.6,whoa:!0,remember:!1,lookAt:"cursor",z:9999,look:{brain:"#ffb3db",toonBands:4,toonShadow:0,outline:2,outlineColor:"#1a0820"},positions:null},O=s=>JSON.parse(JSON.stringify(s)),W=(s,t)=>s==null?t:s!=="false"&&s!=="off"&&s!=="0",H=(s,t)=>s!=null&&s!==""&&!isNaN(+s)?+s:t,N=(s,t)=>{try{return s?JSON.parse(s):t}catch{return t}};function G(s){let t=s.dataset,e=E;return{id:(t.id||"").toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,64),count:Math.max(1,Math.min(12,Math.round(H(t.count,e.count)))),size:H(t.size,e.size),bp:N(t.bp,null)||Ot(N(t.sizes,null))||O(e.bp),style:t.style==="video"?"video":"toon",arms:t.arms==="mesh"?"mesh":"hose",bpm:H(t.bpm,e.bpm),pin:t.pin==="page"?"page":"screen",start:t.start||e.start,throw:W(t.throw,e.throw),bounce:H(t.bounce,e.bounce),whoa:W(t.whoa,e.whoa),remember:W(t.remember,e.remember),lookAt:t.lookAt==="tagged"?"tagged":"cursor",z:H(t.z,e.z),look:{...e.look,...N(t.look,{})},positions:N(t.positions,null)}}function Ot(s){if(!s)return null;let t={};for(let[e,i]of Object.entries(s))+i>0&&(t[e]={size:+i});return t}var K=s=>JSON.stringify(s).replace(/&/g,"&amp;").replace(/'/g,"&#39;");function U(s,{tool:t,spots:e}={}){let i={};for(let[a,d]of Object.entries(s.bp||{})){let u=Object.fromEntries(Object.entries(d).filter(([c,g])=>g!=null&&(e||c!=="positions")));Object.keys(u).length&&(i[a]=u)}let n=e?s.positions:null,r=Object.fromEntries(Object.entries(s.look).filter(([a,d])=>a==="brain"||d!==E.look[a])),o=[...s.id?[`data-id="${s.id}"`]:[],`data-size="${s.size}" data-style="${s.style}" data-arms="${s.arms}" data-bpm="${s.bpm}"`,`data-pin="${s.pin}" data-start="${s.start}" data-throw="${s.throw}" data-bounce="${s.bounce}" data-whoa="${s.whoa}"`,`data-remember="${s.remember}" data-look-at="${s.lookAt}"${s.z!==E.z?` data-z="${s.z}"`:""}`,...Object.keys(i).length?[`data-bp='${K(i)}'`]:[],`data-look='${K(r)}'`,...n?[`data-positions='${K(n)}'`]:[]];return['<!-- Krang Draggable. data-tool: "on" = tuning panel shows, "hidden" = panel invisible until Shift+K, "off" = no tool. -->',`<div data-krang-draggable data-tool="${t?"on":"off"}"`,...o.map(a=>`     ${a}`),"></div>",`<script src="${Dt}" defer><\/script>`].join(`
`)}var L=class s{constructor(t,e,i,n,r="div"){this.parent=t,this.object=e,this.property=i,this._disabled=!1,this._hidden=!1,this.initialValue=this.getValue(),this.domElement=document.createElement(r),this.domElement.classList.add("controller"),this.domElement.classList.add(n),this.$name=document.createElement("div"),this.$name.classList.add("name"),s.nextNameID=s.nextNameID||0,this.$name.id=`lil-gui-name-${++s.nextNameID}`,this.$widget=document.createElement("div"),this.$widget.classList.add("widget"),this.$disable=this.$widget,this.domElement.appendChild(this.$name),this.domElement.appendChild(this.$widget),this.domElement.addEventListener("keydown",o=>o.stopPropagation()),this.domElement.addEventListener("keyup",o=>o.stopPropagation()),this.parent.children.push(this),this.parent.controllers.push(this),this.parent.$children.appendChild(this.domElement),this._listenCallback=this._listenCallback.bind(this),this.name(i)}name(t){return this._name=t,this.$name.textContent=t,this}onChange(t){return this._onChange=t,this}_callOnChange(){this.parent._callOnChange(this),this._onChange!==void 0&&this._onChange.call(this,this.getValue()),this._changed=!0}onFinishChange(t){return this._onFinishChange=t,this}_callOnFinishChange(){this._changed&&(this.parent._callOnFinishChange(this),this._onFinishChange!==void 0&&this._onFinishChange.call(this,this.getValue())),this._changed=!1}reset(){return this.setValue(this.initialValue),this._callOnFinishChange(),this}enable(t=!0){return this.disable(!t)}disable(t=!0){return t===this._disabled?this:(this._disabled=t,this.domElement.classList.toggle("disabled",t),this.$disable.toggleAttribute("disabled",t),this)}show(t=!0){return this._hidden=!t,this.domElement.style.display=this._hidden?"none":"",this}hide(){return this.show(!1)}options(t){let e=this.parent.add(this.object,this.property,t);return e.name(this._name),this.destroy(),e}min(t){return this}max(t){return this}step(t){return this}decimals(t){return this}listen(t=!0){return this._listening=t,this._listenCallbackID!==void 0&&(cancelAnimationFrame(this._listenCallbackID),this._listenCallbackID=void 0),this._listening&&this._listenCallback(),this}_listenCallback(){this._listenCallbackID=requestAnimationFrame(this._listenCallback);let t=this.save();t!==this._listenPrevValue&&this.updateDisplay(),this._listenPrevValue=t}getValue(){return this.object[this.property]}setValue(t){return this.getValue()!==t&&(this.object[this.property]=t,this._callOnChange(),this.updateDisplay()),this}updateDisplay(){return this}load(t){return this.setValue(t),this._callOnFinishChange(),this}save(){return this.getValue()}destroy(){this.listen(!1),this.parent.children.splice(this.parent.children.indexOf(this),1),this.parent.controllers.splice(this.parent.controllers.indexOf(this),1),this.parent.$children.removeChild(this.domElement)}},q=class extends L{constructor(t,e,i){super(t,e,i,"boolean","label"),this.$input=document.createElement("input"),this.$input.setAttribute("type","checkbox"),this.$input.setAttribute("aria-labelledby",this.$name.id),this.$widget.appendChild(this.$input),this.$input.addEventListener("change",()=>{this.setValue(this.$input.checked),this._callOnFinishChange()}),this.$disable=this.$input,this.updateDisplay()}updateDisplay(){return this.$input.checked=this.getValue(),this}};function Z(s){let t,e;return(t=s.match(/(#|0x)?([a-f0-9]{6})/i))?e=t[2]:(t=s.match(/rgb\(\s*(\d*)\s*,\s*(\d*)\s*,\s*(\d*)\s*\)/))?e=parseInt(t[1]).toString(16).padStart(2,0)+parseInt(t[2]).toString(16).padStart(2,0)+parseInt(t[3]).toString(16).padStart(2,0):(t=s.match(/^#?([a-f0-9])([a-f0-9])([a-f0-9])$/i))&&(e=t[1]+t[1]+t[2]+t[2]+t[3]+t[3]),e?"#"+e:!1}var It={isPrimitive:!0,match:s=>typeof s=="string",fromHexString:Z,toHexString:Z},T={isPrimitive:!0,match:s=>typeof s=="number",fromHexString:s=>parseInt(s.substring(1),16),toHexString:s=>"#"+s.toString(16).padStart(6,0)},Ht={isPrimitive:!1,match:s=>Array.isArray(s),fromHexString(s,t,e=1){let i=T.fromHexString(s);t[0]=(i>>16&255)/255*e,t[1]=(i>>8&255)/255*e,t[2]=(i&255)/255*e},toHexString([s,t,e],i=1){i=255/i;let n=s*i<<16^t*i<<8^e*i<<0;return T.toHexString(n)}},Vt={isPrimitive:!1,match:s=>Object(s)===s,fromHexString(s,t,e=1){let i=T.fromHexString(s);t.r=(i>>16&255)/255*e,t.g=(i>>8&255)/255*e,t.b=(i&255)/255*e},toHexString({r:s,g:t,b:e},i=1){i=255/i;let n=s*i<<16^t*i<<8^e*i<<0;return T.toHexString(n)}},Tt=[It,T,Ht,Vt];function Bt(s){return Tt.find(t=>t.match(s))}var Q=class extends L{constructor(t,e,i,n){super(t,e,i,"color"),this.$input=document.createElement("input"),this.$input.setAttribute("type","color"),this.$input.setAttribute("tabindex",-1),this.$input.setAttribute("aria-labelledby",this.$name.id),this.$text=document.createElement("input"),this.$text.setAttribute("type","text"),this.$text.setAttribute("spellcheck","false"),this.$text.setAttribute("aria-labelledby",this.$name.id),this.$display=document.createElement("div"),this.$display.classList.add("display"),this.$display.appendChild(this.$input),this.$widget.appendChild(this.$display),this.$widget.appendChild(this.$text),this._format=Bt(this.initialValue),this._rgbScale=n,this._initialValueHexString=this.save(),this._textFocused=!1,this.$input.addEventListener("input",()=>{this._setValueFromHexString(this.$input.value)}),this.$input.addEventListener("blur",()=>{this._callOnFinishChange()}),this.$text.addEventListener("input",()=>{let r=Z(this.$text.value);r&&this._setValueFromHexString(r)}),this.$text.addEventListener("focus",()=>{this._textFocused=!0,this.$text.select()}),this.$text.addEventListener("blur",()=>{this._textFocused=!1,this.updateDisplay(),this._callOnFinishChange()}),this.$disable=this.$text,this.updateDisplay()}reset(){return this._setValueFromHexString(this._initialValueHexString),this}_setValueFromHexString(t){if(this._format.isPrimitive){let e=this._format.fromHexString(t);this.setValue(e)}else this._format.fromHexString(t,this.getValue(),this._rgbScale),this._callOnChange(),this.updateDisplay()}save(){return this._format.toHexString(this.getValue(),this._rgbScale)}load(t){return this._setValueFromHexString(t),this._callOnFinishChange(),this}updateDisplay(){return this.$input.value=this._format.toHexString(this.getValue(),this._rgbScale),this._textFocused||(this.$text.value=this.$input.value.substring(1)),this.$display.style.backgroundColor=this.$input.value,this}},V=class extends L{constructor(t,e,i){super(t,e,i,"function"),this.$button=document.createElement("button"),this.$button.appendChild(this.$name),this.$widget.appendChild(this.$button),this.$button.addEventListener("click",n=>{n.preventDefault(),this.getValue().call(this.object),this._callOnChange()}),this.$button.addEventListener("touchstart",()=>{},{passive:!0}),this.$disable=this.$button}},tt=class extends L{constructor(t,e,i,n,r,o){super(t,e,i,"number"),this._initInput(),this.min(n),this.max(r);let a=o!==void 0;this.step(a?o:this._getImplicitStep(),a),this.updateDisplay()}decimals(t){return this._decimals=t,this.updateDisplay(),this}min(t){return this._min=t,this._onUpdateMinMax(),this}max(t){return this._max=t,this._onUpdateMinMax(),this}step(t,e=!0){return this._step=t,this._stepExplicit=e,this}updateDisplay(){let t=this.getValue();if(this._hasSlider){let e=(t-this._min)/(this._max-this._min);e=Math.max(0,Math.min(e,1)),this.$fill.style.width=e*100+"%"}return this._inputFocused||(this.$input.value=this._decimals===void 0?t:t.toFixed(this._decimals)),this}_initInput(){this.$input=document.createElement("input"),this.$input.setAttribute("type","text"),this.$input.setAttribute("aria-labelledby",this.$name.id),window.matchMedia("(pointer: coarse)").matches&&(this.$input.setAttribute("type","number"),this.$input.setAttribute("step","any")),this.$widget.appendChild(this.$input),this.$disable=this.$input;let e=()=>{let p=parseFloat(this.$input.value);isNaN(p)||(this._stepExplicit&&(p=this._snap(p)),this.setValue(this._clamp(p)))},i=p=>{let b=parseFloat(this.$input.value);isNaN(b)||(this._snapClampSetValue(b+p),this.$input.value=this.getValue())},n=p=>{p.key==="Enter"&&this.$input.blur(),p.code==="ArrowUp"&&(p.preventDefault(),i(this._step*this._arrowKeyMultiplier(p))),p.code==="ArrowDown"&&(p.preventDefault(),i(this._step*this._arrowKeyMultiplier(p)*-1))},r=p=>{this._inputFocused&&(p.preventDefault(),i(this._step*this._normalizeMouseWheel(p)))},o=!1,a,d,u,c,g,h=5,w=p=>{a=p.clientX,d=u=p.clientY,o=!0,c=this.getValue(),g=0,window.addEventListener("mousemove",v),window.addEventListener("mouseup",f)},v=p=>{if(o){let b=p.clientX-a,_=p.clientY-d;Math.abs(_)>h?(p.preventDefault(),this.$input.blur(),o=!1,this._setDraggingStyle(!0,"vertical")):Math.abs(b)>h&&f()}if(!o){let b=p.clientY-u;g-=b*this._step*this._arrowKeyMultiplier(p),c+g>this._max?g=this._max-c:c+g<this._min&&(g=this._min-c),this._snapClampSetValue(c+g)}u=p.clientY},f=()=>{this._setDraggingStyle(!1,"vertical"),this._callOnFinishChange(),window.removeEventListener("mousemove",v),window.removeEventListener("mouseup",f)},x=()=>{this._inputFocused=!0},m=()=>{this._inputFocused=!1,this.updateDisplay(),this._callOnFinishChange()};this.$input.addEventListener("input",e),this.$input.addEventListener("keydown",n),this.$input.addEventListener("wheel",r,{passive:!1}),this.$input.addEventListener("mousedown",w),this.$input.addEventListener("focus",x),this.$input.addEventListener("blur",m)}_initSlider(){this._hasSlider=!0,this.$slider=document.createElement("div"),this.$slider.classList.add("slider"),this.$fill=document.createElement("div"),this.$fill.classList.add("fill"),this.$slider.appendChild(this.$fill),this.$widget.insertBefore(this.$slider,this.$input),this.domElement.classList.add("hasSlider");let t=(m,p,b,_,$)=>(m-p)/(b-p)*($-_)+_,e=m=>{let p=this.$slider.getBoundingClientRect(),b=t(m,p.left,p.right,this._min,this._max);this._snapClampSetValue(b)},i=m=>{this._setDraggingStyle(!0),e(m.clientX),window.addEventListener("mousemove",n),window.addEventListener("mouseup",r)},n=m=>{e(m.clientX)},r=()=>{this._callOnFinishChange(),this._setDraggingStyle(!1),window.removeEventListener("mousemove",n),window.removeEventListener("mouseup",r)},o=!1,a,d,u=m=>{m.preventDefault(),this._setDraggingStyle(!0),e(m.touches[0].clientX),o=!1},c=m=>{m.touches.length>1||(this._hasScrollBar?(a=m.touches[0].clientX,d=m.touches[0].clientY,o=!0):u(m),window.addEventListener("touchmove",g,{passive:!1}),window.addEventListener("touchend",h))},g=m=>{if(o){let p=m.touches[0].clientX-a,b=m.touches[0].clientY-d;Math.abs(p)>Math.abs(b)?u(m):(window.removeEventListener("touchmove",g),window.removeEventListener("touchend",h))}else m.preventDefault(),e(m.touches[0].clientX)},h=()=>{this._callOnFinishChange(),this._setDraggingStyle(!1),window.removeEventListener("touchmove",g),window.removeEventListener("touchend",h)},w=this._callOnFinishChange.bind(this),v=400,f,x=m=>{if(Math.abs(m.deltaX)<Math.abs(m.deltaY)&&this._hasScrollBar)return;m.preventDefault();let b=this._normalizeMouseWheel(m)*this._step;this._snapClampSetValue(this.getValue()+b),this.$input.value=this.getValue(),clearTimeout(f),f=setTimeout(w,v)};this.$slider.addEventListener("mousedown",i),this.$slider.addEventListener("touchstart",c,{passive:!1}),this.$slider.addEventListener("wheel",x,{passive:!1})}_setDraggingStyle(t,e="horizontal"){this.$slider&&this.$slider.classList.toggle("active",t),document.body.classList.toggle("lil-gui-dragging",t),document.body.classList.toggle(`lil-gui-${e}`,t)}_getImplicitStep(){return this._hasMin&&this._hasMax?(this._max-this._min)/1e3:.1}_onUpdateMinMax(){!this._hasSlider&&this._hasMin&&this._hasMax&&(this._stepExplicit||this.step(this._getImplicitStep(),!1),this._initSlider(),this.updateDisplay())}_normalizeMouseWheel(t){let{deltaX:e,deltaY:i}=t;return Math.floor(t.deltaY)!==t.deltaY&&t.wheelDelta&&(e=0,i=-t.wheelDelta/120,i*=this._stepExplicit?1:10),e+-i}_arrowKeyMultiplier(t){let e=this._stepExplicit?1:10;return t.shiftKey?e*=10:t.altKey&&(e/=10),e}_snap(t){let e=Math.round(t/this._step)*this._step;return parseFloat(e.toPrecision(15))}_clamp(t){return t<this._min&&(t=this._min),t>this._max&&(t=this._max),t}_snapClampSetValue(t){this.setValue(this._clamp(this._snap(t)))}get _hasScrollBar(){let t=this.parent.root.$children;return t.scrollHeight>t.clientHeight}get _hasMin(){return this._min!==void 0}get _hasMax(){return this._max!==void 0}},et=class extends L{constructor(t,e,i,n){super(t,e,i,"option"),this.$select=document.createElement("select"),this.$select.setAttribute("aria-labelledby",this.$name.id),this.$display=document.createElement("div"),this.$display.classList.add("display"),this.$select.addEventListener("change",()=>{this.setValue(this._values[this.$select.selectedIndex]),this._callOnFinishChange()}),this.$select.addEventListener("focus",()=>{this.$display.classList.add("focus")}),this.$select.addEventListener("blur",()=>{this.$display.classList.remove("focus")}),this.$widget.appendChild(this.$select),this.$widget.appendChild(this.$display),this.$disable=this.$select,this.options(n)}options(t){return this._values=Array.isArray(t)?t:Object.values(t),this._names=Array.isArray(t)?t:Object.keys(t),this.$select.replaceChildren(),this._names.forEach(e=>{let i=document.createElement("option");i.textContent=e,this.$select.appendChild(i)}),this.updateDisplay(),this}updateDisplay(){let t=this.getValue(),e=this._values.indexOf(t);return this.$select.selectedIndex=e,this.$display.textContent=e===-1?t:this._names[e],this}},it=class extends L{constructor(t,e,i){super(t,e,i,"string"),this.$input=document.createElement("input"),this.$input.setAttribute("type","text"),this.$input.setAttribute("spellcheck","false"),this.$input.setAttribute("aria-labelledby",this.$name.id),this.$input.addEventListener("input",()=>{this.setValue(this.$input.value)}),this.$input.addEventListener("keydown",n=>{n.code==="Enter"&&this.$input.blur()}),this.$input.addEventListener("blur",()=>{this._callOnFinishChange()}),this.$widget.appendChild(this.$input),this.$disable=this.$input,this.updateDisplay()}updateDisplay(){return this.$input.value=this.getValue(),this}},Pt=`.lil-gui {
  font-family: var(--font-family);
  font-size: var(--font-size);
  line-height: 1;
  font-weight: normal;
  font-style: normal;
  text-align: left;
  color: var(--text-color);
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
  --background-color: #1f1f1f;
  --text-color: #ebebeb;
  --title-background-color: #111111;
  --title-text-color: #ebebeb;
  --widget-color: #424242;
  --hover-color: #4f4f4f;
  --focus-color: #595959;
  --number-color: #2cc9ff;
  --string-color: #a2db3c;
  --font-size: 11px;
  --input-font-size: 11px;
  --font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
  --font-family-mono: Menlo, Monaco, Consolas, "Droid Sans Mono", monospace;
  --padding: 4px;
  --spacing: 4px;
  --widget-height: 20px;
  --title-height: calc(var(--widget-height) + var(--spacing) * 1.25);
  --name-width: 45%;
  --slider-knob-width: 2px;
  --slider-input-width: 27%;
  --color-input-width: 27%;
  --slider-input-min-width: 45px;
  --color-input-min-width: 45px;
  --folder-indent: 7px;
  --widget-padding: 0 0 0 3px;
  --widget-border-radius: 2px;
  --checkbox-size: calc(0.75 * var(--widget-height));
  --scrollbar-width: 5px;
}
.lil-gui, .lil-gui * {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
.lil-gui.root {
  width: var(--width, 245px);
  display: flex;
  flex-direction: column;
  background: var(--background-color);
}
.lil-gui.root > .title {
  background: var(--title-background-color);
  color: var(--title-text-color);
}
.lil-gui.root > .children {
  overflow-x: hidden;
  overflow-y: auto;
}
.lil-gui.root > .children::-webkit-scrollbar {
  width: var(--scrollbar-width);
  height: var(--scrollbar-width);
  background: var(--background-color);
}
.lil-gui.root > .children::-webkit-scrollbar-thumb {
  border-radius: var(--scrollbar-width);
  background: var(--focus-color);
}
@media (pointer: coarse) {
  .lil-gui.allow-touch-styles, .lil-gui.allow-touch-styles .lil-gui {
    --widget-height: 28px;
    --padding: 6px;
    --spacing: 6px;
    --font-size: 13px;
    --input-font-size: 16px;
    --folder-indent: 10px;
    --scrollbar-width: 7px;
    --slider-input-min-width: 50px;
    --color-input-min-width: 65px;
  }
}
.lil-gui.force-touch-styles, .lil-gui.force-touch-styles .lil-gui {
  --widget-height: 28px;
  --padding: 6px;
  --spacing: 6px;
  --font-size: 13px;
  --input-font-size: 16px;
  --folder-indent: 10px;
  --scrollbar-width: 7px;
  --slider-input-min-width: 50px;
  --color-input-min-width: 65px;
}
.lil-gui.autoPlace {
  max-height: 100%;
  position: fixed;
  top: 0;
  right: 15px;
  z-index: 1001;
}

.lil-gui .controller {
  display: flex;
  align-items: center;
  padding: 0 var(--padding);
  margin: var(--spacing) 0;
}
.lil-gui .controller.disabled {
  opacity: 0.5;
}
.lil-gui .controller.disabled, .lil-gui .controller.disabled * {
  pointer-events: none !important;
}
.lil-gui .controller > .name {
  min-width: var(--name-width);
  flex-shrink: 0;
  white-space: pre;
  padding-right: var(--spacing);
  line-height: var(--widget-height);
}
.lil-gui .controller .widget {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  min-height: var(--widget-height);
}
.lil-gui .controller.string input {
  color: var(--string-color);
}
.lil-gui .controller.boolean {
  cursor: pointer;
}
.lil-gui .controller.color .display {
  width: 100%;
  height: var(--widget-height);
  border-radius: var(--widget-border-radius);
  position: relative;
}
@media (hover: hover) {
  .lil-gui .controller.color .display:hover:before {
    content: " ";
    display: block;
    position: absolute;
    border-radius: var(--widget-border-radius);
    border: 1px solid #fff9;
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;
  }
}
.lil-gui .controller.color input[type=color] {
  opacity: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}
.lil-gui .controller.color input[type=text] {
  margin-left: var(--spacing);
  font-family: var(--font-family-mono);
  min-width: var(--color-input-min-width);
  width: var(--color-input-width);
  flex-shrink: 0;
}
.lil-gui .controller.option select {
  opacity: 0;
  position: absolute;
  width: 100%;
  max-width: 100%;
}
.lil-gui .controller.option .display {
  position: relative;
  pointer-events: none;
  border-radius: var(--widget-border-radius);
  height: var(--widget-height);
  line-height: var(--widget-height);
  max-width: 100%;
  overflow: hidden;
  word-break: break-all;
  padding-left: 0.55em;
  padding-right: 1.75em;
  background: var(--widget-color);
}
@media (hover: hover) {
  .lil-gui .controller.option .display.focus {
    background: var(--focus-color);
  }
}
.lil-gui .controller.option .display.active {
  background: var(--focus-color);
}
.lil-gui .controller.option .display:after {
  font-family: "lil-gui";
  content: "\u2195";
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  padding-right: 0.375em;
}
.lil-gui .controller.option .widget,
.lil-gui .controller.option select {
  cursor: pointer;
}
@media (hover: hover) {
  .lil-gui .controller.option .widget:hover .display {
    background: var(--hover-color);
  }
}
.lil-gui .controller.number input {
  color: var(--number-color);
}
.lil-gui .controller.number.hasSlider input {
  margin-left: var(--spacing);
  width: var(--slider-input-width);
  min-width: var(--slider-input-min-width);
  flex-shrink: 0;
}
.lil-gui .controller.number .slider {
  width: 100%;
  height: var(--widget-height);
  background: var(--widget-color);
  border-radius: var(--widget-border-radius);
  padding-right: var(--slider-knob-width);
  overflow: hidden;
  cursor: ew-resize;
  touch-action: pan-y;
}
@media (hover: hover) {
  .lil-gui .controller.number .slider:hover {
    background: var(--hover-color);
  }
}
.lil-gui .controller.number .slider.active {
  background: var(--focus-color);
}
.lil-gui .controller.number .slider.active .fill {
  opacity: 0.95;
}
.lil-gui .controller.number .fill {
  height: 100%;
  border-right: var(--slider-knob-width) solid var(--number-color);
  box-sizing: content-box;
}

.lil-gui-dragging .lil-gui {
  --hover-color: var(--widget-color);
}
.lil-gui-dragging * {
  cursor: ew-resize !important;
}

.lil-gui-dragging.lil-gui-vertical * {
  cursor: ns-resize !important;
}

.lil-gui .title {
  height: var(--title-height);
  line-height: calc(var(--title-height) - 4px);
  font-weight: 600;
  padding: 0 var(--padding);
  -webkit-tap-highlight-color: transparent;
  cursor: pointer;
  outline: none;
  text-decoration-skip: objects;
}
.lil-gui .title:before {
  font-family: "lil-gui";
  content: "\u25BE";
  padding-right: 2px;
  display: inline-block;
}
.lil-gui .title:active {
  background: var(--title-background-color);
  opacity: 0.75;
}
@media (hover: hover) {
  body:not(.lil-gui-dragging) .lil-gui .title:hover {
    background: var(--title-background-color);
    opacity: 0.85;
  }
  .lil-gui .title:focus {
    text-decoration: underline var(--focus-color);
  }
}
.lil-gui.root > .title:focus {
  text-decoration: none !important;
}
.lil-gui.closed > .title:before {
  content: "\u25B8";
}
.lil-gui.closed > .children {
  transform: translateY(-7px);
  opacity: 0;
}
.lil-gui.closed:not(.transition) > .children {
  display: none;
}
.lil-gui.transition > .children {
  transition-duration: 300ms;
  transition-property: height, opacity, transform;
  transition-timing-function: cubic-bezier(0.2, 0.6, 0.35, 1);
  overflow: hidden;
  pointer-events: none;
}
.lil-gui .children:empty:before {
  content: "Empty";
  padding: 0 var(--padding);
  margin: var(--spacing) 0;
  display: block;
  height: var(--widget-height);
  font-style: italic;
  line-height: var(--widget-height);
  opacity: 0.5;
}
.lil-gui.root > .children > .lil-gui > .title {
  border: 0 solid var(--widget-color);
  border-width: 1px 0;
  transition: border-color 300ms;
}
.lil-gui.root > .children > .lil-gui.closed > .title {
  border-bottom-color: transparent;
}
.lil-gui + .controller {
  border-top: 1px solid var(--widget-color);
  margin-top: 0;
  padding-top: var(--spacing);
}
.lil-gui .lil-gui .lil-gui > .title {
  border: none;
}
.lil-gui .lil-gui .lil-gui > .children {
  border: none;
  margin-left: var(--folder-indent);
  border-left: 2px solid var(--widget-color);
}
.lil-gui .lil-gui .controller {
  border: none;
}

.lil-gui label, .lil-gui input, .lil-gui button {
  -webkit-tap-highlight-color: transparent;
}
.lil-gui input {
  border: 0;
  outline: none;
  font-family: var(--font-family);
  font-size: var(--input-font-size);
  border-radius: var(--widget-border-radius);
  height: var(--widget-height);
  background: var(--widget-color);
  color: var(--text-color);
  width: 100%;
}
@media (hover: hover) {
  .lil-gui input:hover {
    background: var(--hover-color);
  }
  .lil-gui input:active {
    background: var(--focus-color);
  }
}
.lil-gui input:disabled {
  opacity: 1;
}
.lil-gui input[type=text],
.lil-gui input[type=number] {
  padding: var(--widget-padding);
  -moz-appearance: textfield;
}
.lil-gui input[type=text]:focus,
.lil-gui input[type=number]:focus {
  background: var(--focus-color);
}
.lil-gui input[type=checkbox] {
  appearance: none;
  width: var(--checkbox-size);
  height: var(--checkbox-size);
  border-radius: var(--widget-border-radius);
  text-align: center;
  cursor: pointer;
}
.lil-gui input[type=checkbox]:checked:before {
  font-family: "lil-gui";
  content: "\u2713";
  font-size: var(--checkbox-size);
  line-height: var(--checkbox-size);
}
@media (hover: hover) {
  .lil-gui input[type=checkbox]:focus {
    box-shadow: inset 0 0 0 1px var(--focus-color);
  }
}
.lil-gui button {
  outline: none;
  cursor: pointer;
  font-family: var(--font-family);
  font-size: var(--font-size);
  color: var(--text-color);
  width: 100%;
  height: var(--widget-height);
  text-transform: none;
  background: var(--widget-color);
  border-radius: var(--widget-border-radius);
  border: none;
}
@media (hover: hover) {
  .lil-gui button:hover {
    background: var(--hover-color);
  }
  .lil-gui button:focus {
    box-shadow: inset 0 0 0 1px var(--focus-color);
  }
}
.lil-gui button:active {
  background: var(--focus-color);
}

@font-face {
  font-family: "lil-gui";
  src: url("data:application/font-woff;charset=utf-8;base64,d09GRgABAAAAAAUsAAsAAAAACJwAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAABHU1VCAAABCAAAAH4AAADAImwmYE9TLzIAAAGIAAAAPwAAAGBKqH5SY21hcAAAAcgAAAD0AAACrukyyJBnbHlmAAACvAAAAF8AAACEIZpWH2hlYWQAAAMcAAAAJwAAADZfcj2zaGhlYQAAA0QAAAAYAAAAJAC5AHhobXR4AAADXAAAABAAAABMAZAAAGxvY2EAAANsAAAAFAAAACgCEgIybWF4cAAAA4AAAAAeAAAAIAEfABJuYW1lAAADoAAAASIAAAIK9SUU/XBvc3QAAATEAAAAZgAAAJCTcMc2eJxVjbEOgjAURU+hFRBK1dGRL+ALnAiToyMLEzFpnPz/eAshwSa97517c/MwwJmeB9kwPl+0cf5+uGPZXsqPu4nvZabcSZldZ6kfyWnomFY/eScKqZNWupKJO6kXN3K9uCVoL7iInPr1X5baXs3tjuMqCtzEuagm/AAlzQgPAAB4nGNgYRBlnMDAysDAYM/gBiT5oLQBAwuDJAMDEwMrMwNWEJDmmsJwgCFeXZghBcjlZMgFCzOiKOIFAB71Bb8AeJy1kjFuwkAQRZ+DwRAwBtNQRUGKQ8OdKCAWUhAgKLhIuAsVSpWz5Bbkj3dEgYiUIszqWdpZe+Z7/wB1oCYmIoboiwiLT2WjKl/jscrHfGg/pKdMkyklC5Zs2LEfHYpjcRoPzme9MWWmk3dWbK9ObkWkikOetJ554fWyoEsmdSlt+uR0pCJR34b6t/TVg1SY3sYvdf8vuiKrpyaDXDISiegp17p7579Gp3p++y7HPAiY9pmTibljrr85qSidtlg4+l25GLCaS8e6rRxNBmsnERunKbaOObRz7N72ju5vdAjYpBXHgJylOAVsMseDAPEP8LYoUHicY2BiAAEfhiAGJgZWBgZ7RnFRdnVJELCQlBSRlATJMoLV2DK4glSYs6ubq5vbKrJLSbGrgEmovDuDJVhe3VzcXFwNLCOILB/C4IuQ1xTn5FPilBTj5FPmBAB4WwoqAHicY2BkYGAA4sk1sR/j+W2+MnAzpDBgAyEMQUCSg4EJxAEAwUgFHgB4nGNgZGBgSGFggJMhDIwMqEAYAByHATJ4nGNgAIIUNEwmAABl3AGReJxjYAACIQYlBiMGJ3wQAEcQBEV4nGNgZGBgEGZgY2BiAAEQyQWEDAz/wXwGAAsPATIAAHicXdBNSsNAHAXwl35iA0UQXYnMShfS9GPZA7T7LgIu03SSpkwzYTIt1BN4Ak/gKTyAeCxfw39jZkjymzcvAwmAW/wgwHUEGDb36+jQQ3GXGot79L24jxCP4gHzF/EIr4jEIe7wxhOC3g2TMYy4Q7+Lu/SHuEd/ivt4wJd4wPxbPEKMX3GI5+DJFGaSn4qNzk8mcbKSR6xdXdhSzaOZJGtdapd4vVPbi6rP+cL7TGXOHtXKll4bY1Xl7EGnPtp7Xy2n00zyKLVHfkHBa4IcJ2oD3cgggWvt/V/FbDrUlEUJhTn/0azVWbNTNr0Ens8de1tceK9xZmfB1CPjOmPH4kitmvOubcNpmVTN3oFJyjzCvnmrwhJTzqzVj9jiSX911FjeAAB4nG3HMRKCMBBA0f0giiKi4DU8k0V2GWbIZDOh4PoWWvq6J5V8If9NVNQcaDhyouXMhY4rPTcG7jwYmXhKq8Wz+p762aNaeYXom2n3m2dLTVgsrCgFJ7OTmIkYbwIbC6vIB7WmFfAAAA==") format("woff");
}`;function Nt(s){let t=document.createElement("style");t.innerHTML=s;let e=document.querySelector("head link[rel=stylesheet], head style");e?document.head.insertBefore(t,e):document.head.appendChild(t)}var ct=!1,st=class s{constructor({parent:t,autoPlace:e=t===void 0,container:i,width:n,title:r="Controls",closeFolders:o=!1,injectStyles:a=!0,touchStyles:d=!0}={}){if(this.parent=t,this.root=t?t.root:this,this.children=[],this.controllers=[],this.folders=[],this._closed=!1,this._hidden=!1,this.domElement=document.createElement("div"),this.domElement.classList.add("lil-gui"),this.$title=document.createElement("div"),this.$title.classList.add("title"),this.$title.setAttribute("role","button"),this.$title.setAttribute("aria-expanded",!0),this.$title.setAttribute("tabindex",0),this.$title.addEventListener("click",()=>this.openAnimated(this._closed)),this.$title.addEventListener("keydown",u=>{(u.code==="Enter"||u.code==="Space")&&(u.preventDefault(),this.$title.click())}),this.$title.addEventListener("touchstart",()=>{},{passive:!0}),this.$children=document.createElement("div"),this.$children.classList.add("children"),this.domElement.appendChild(this.$title),this.domElement.appendChild(this.$children),this.title(r),this.parent){this.parent.children.push(this),this.parent.folders.push(this),this.parent.$children.appendChild(this.domElement);return}this.domElement.classList.add("root"),d&&this.domElement.classList.add("allow-touch-styles"),!ct&&a&&(Nt(Pt),ct=!0),i?i.appendChild(this.domElement):e&&(this.domElement.classList.add("autoPlace"),document.body.appendChild(this.domElement)),n&&this.domElement.style.setProperty("--width",n+"px"),this._closeFolders=o}add(t,e,i,n,r){if(Object(i)===i)return new et(this,t,e,i);let o=t[e];switch(typeof o){case"number":return new tt(this,t,e,i,n,r);case"boolean":return new q(this,t,e);case"string":return new it(this,t,e);case"function":return new V(this,t,e)}console.error(`gui.add failed
	property:`,e,`
	object:`,t,`
	value:`,o)}addColor(t,e,i=1){return new Q(this,t,e,i)}addFolder(t){let e=new s({parent:this,title:t});return this.root._closeFolders&&e.close(),e}load(t,e=!0){return t.controllers&&this.controllers.forEach(i=>{i instanceof V||i._name in t.controllers&&i.load(t.controllers[i._name])}),e&&t.folders&&this.folders.forEach(i=>{i._title in t.folders&&i.load(t.folders[i._title])}),this}save(t=!0){let e={controllers:{},folders:{}};return this.controllers.forEach(i=>{if(!(i instanceof V)){if(i._name in e.controllers)throw new Error(`Cannot save GUI with duplicate property "${i._name}"`);e.controllers[i._name]=i.save()}}),t&&this.folders.forEach(i=>{if(i._title in e.folders)throw new Error(`Cannot save GUI with duplicate folder "${i._title}"`);e.folders[i._title]=i.save()}),e}open(t=!0){return this._setClosed(!t),this.$title.setAttribute("aria-expanded",!this._closed),this.domElement.classList.toggle("closed",this._closed),this}close(){return this.open(!1)}_setClosed(t){this._closed!==t&&(this._closed=t,this._callOnOpenClose(this))}show(t=!0){return this._hidden=!t,this.domElement.style.display=this._hidden?"none":"",this}hide(){return this.show(!1)}openAnimated(t=!0){return this._setClosed(!t),this.$title.setAttribute("aria-expanded",!this._closed),requestAnimationFrame(()=>{let e=this.$children.clientHeight;this.$children.style.height=e+"px",this.domElement.classList.add("transition");let i=r=>{r.target===this.$children&&(this.$children.style.height="",this.domElement.classList.remove("transition"),this.$children.removeEventListener("transitionend",i))};this.$children.addEventListener("transitionend",i);let n=t?this.$children.scrollHeight:0;this.domElement.classList.toggle("closed",!t),requestAnimationFrame(()=>{this.$children.style.height=n+"px"})}),this}title(t){return this._title=t,this.$title.textContent=t,this}reset(t=!0){return(t?this.controllersRecursive():this.controllers).forEach(i=>i.reset()),this}onChange(t){return this._onChange=t,this}_callOnChange(t){this.parent&&this.parent._callOnChange(t),this._onChange!==void 0&&this._onChange.call(this,{object:t.object,property:t.property,value:t.getValue(),controller:t})}onFinishChange(t){return this._onFinishChange=t,this}_callOnFinishChange(t){this.parent&&this.parent._callOnFinishChange(t),this._onFinishChange!==void 0&&this._onFinishChange.call(this,{object:t.object,property:t.property,value:t.getValue(),controller:t})}onOpenClose(t){return this._onOpenClose=t,this}_callOnOpenClose(t){this.parent&&this.parent._callOnOpenClose(t),this._onOpenClose!==void 0&&this._onOpenClose.call(this,t)}destroy(){this.parent&&(this.parent.children.splice(this.parent.children.indexOf(this),1),this.parent.folders.splice(this.parent.folders.indexOf(this),1)),this.domElement.parentElement&&this.domElement.parentElement.removeChild(this.domElement),Array.from(this.children).forEach(t=>t.destroy())}controllersRecursive(){let t=Array.from(this.controllers);return this.folders.forEach(e=>{t=t.concat(e.controllersRecursive())}),t}foldersRecursive(){let t=Array.from(this.folders);return this.folders.forEach(e=>{t=t.concat(e.foldersRecursive())}),t}},ut=st;var Rt=`
.kd-panel.lil-gui.root{position:fixed;top:12px;right:12px;--width:290px;--name-width:48%;
  max-height:calc(100vh - 24px);overflow:auto;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.3)}
@media (max-width:600px){.kd-panel.lil-gui.root{--width:calc(100vw - 24px);top:auto;bottom:12px;max-height:55vh}}
.kd-panel .kd-go{color:#d7ff3a}
.kd-show{position:fixed;top:12px;right:12px;font:600 12px system-ui,sans-serif;border:0;border-radius:99px;
  padding:7px 11px;background:#1f1f1f;color:#eee;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3)}
.kd-dlg{border:0;border-radius:14px;padding:18px;width:min(660px,calc(100vw - 32px));box-sizing:border-box;
  box-shadow:0 20px 60px rgba(0,0,0,.35);color:#2a0d2a;background:#fff;font:14px/1.45 system-ui,sans-serif}
.kd-dlg::backdrop{background:rgba(20,0,20,.45)}
.kd-dlg h3{margin:0 0 6px}.kd-dlg ol{margin:0 0 10px;padding-left:1.2em}
.kd-dlg textarea{width:100%;height:220px;box-sizing:border-box;font:12px/1.45 ui-monospace,monospace;border:2px solid #2a0d2a;border-radius:8px;padding:8px;color:#2a0d2a;background:#fff}
.kd-dlg .row{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap}
.kd-dlg button{font:inherit;border:2px solid #2a0d2a;background:#fff;color:#2a0d2a;border-radius:8px;padding:5px 12px;cursor:pointer}
.kd-dlg button.primary{background:#2a0d2a;color:#fff}`,pt=!1,Yt={builder:{title:"Krang Draggable \xB7 builder",go:"\u{1F4CB} copy embed code",head:"Embed code",steps:`<li>Paste it into an HTML Embed on your page (Webstudio: "Client only" on).</li>
      <li>It has <code>data-tool="on"</code>: tune it there, in place, with the same controls.</li>
      <li>Click <b>\u{1F4CB} generate code</b>, copy / save it, paste it over the embed (controls off) and publish.</li>`},tool:{title:"Krang Draggable tool",go:"\u{1F4CB} generate code",head:"Your Krang Draggable code",steps:`<li><b>Copy</b> it (and <b>save</b> a copy if you like).</li>
      <li>Paste it over this embed's code, replacing everything, then publish.</li>
      <li>It has <code>data-tool="off"</code>, so the controls are gone on the live page. To tune again later, change it to <code>"on"</code>.</li>`}};function gt(s,{mode:t="tool",persistKey:e,startHidden:i=!1}={}){if(!pt){let l=document.createElement("style");l.textContent=Rt,document.head.appendChild(l),pt=!0}let n=s.S,r=Yt[t],o=n.z+10,a={spots:t==="tool"},d=document.createElement("dialog");d.className="kd-dlg",d.innerHTML=`<h3>${r.head}</h3><ol>${r.steps}</ol>
    <textarea readonly spellcheck="false"></textarea>
    <div class="row"><button data-a="save">\u{1F4BE} save as text file</button><button data-a="close">close</button><button data-a="copy" class="primary">\u{1F4CB} copy</button></div>`,document.body.appendChild(d);let u=d.querySelector("textarea");u.addEventListener("focus",()=>u.select()),d.addEventListener("click",async l=>{let A=l.target.dataset?.a;if(A){if(A==="close"&&d.close(),A==="copy"){let y=l.target.textContent;try{await navigator.clipboard.writeText(u.value),l.target.textContent="copied!"}catch{u.select(),l.target.textContent="press Ctrl+C"}setTimeout(()=>l.target.textContent=y,1600)}if(A==="save"){let y=new Date().toISOString().slice(0,16).replace(/[-:T]/g,""),k=document.createElement("a");k.href=URL.createObjectURL(new Blob([u.value],{type:"text/plain"})),k.download=`krang-draggable-${y}.txt`,k.click(),setTimeout(()=>URL.revokeObjectURL(k.href),2e3)}}});let c=()=>{u.value=s.snippet({tool:t==="builder",spots:a.spots}),d.showModal()},g=document.querySelectorAll("[data-krang-draggable]").length>1,h=new ut({title:r.title+(g?` \xB7 Krang ${s.slot+1}`:"")});if(s.slot&&innerWidth>=600&&(h.domElement.style.right=12+s.slot*302+"px"),h.domElement.classList.add("kd-panel"),h.domElement.style.zIndex=o,innerWidth<600&&h.close(),h.add({go:c},"go").name(r.go).domElement.classList.add("kd-go"),t==="tool"){let l="krang.draggable.pw",A={msg:n.id?`id: ${n.id}`:"not saved to the site yet"},y=document.createElement("dialog");y.className="kd-dlg",y.innerHTML=`<h3>\u{1F4BE} Save to site</h3>
      <p style="margin:0 0 10px">Saves this Krang's settings online. Every visitor gets them on their next load, no re-pasting.</p>
      <form><label style="display:block;margin-bottom:6px">Password
        <input type="password" autocomplete="current-password" style="display:block;width:100%;box-sizing:border-box;font:inherit;padding:6px 8px;margin-top:4px;border:2px solid #2a0d2a;border-radius:8px"></label>
        <div class="row"><button type="button" data-a="x">cancel</button><button class="primary">save</button></div></form>`,document.body.appendChild(y);let k=y.querySelector("input");y.querySelector('[data-a="x"]').onclick=()=>y.close();let D=()=>{w.updateDisplay()},ht=async S=>{n.id||(n.id="krang-"+Math.random().toString(36).slice(2,8)),A.msg="saving\u2026",D();let dt=JSON.parse(JSON.stringify(n));delete dt.id;let P=await s.saveToSite(n.id,dt,S);if(P.ok){try{sessionStorage.setItem(l,S)}catch{}let $t=!s.configEl?.dataset.id;A.msg=`saved \u2713 ${new Date().toTimeString().slice(0,5)} \xB7 id: ${n.id}`,$t&&(A.msg+=" \xB7 now \u{1F4CB} generate code + paste once (adds the id)")}else{if(/password/.test(P.error||""))try{sessionStorage.removeItem(l)}catch{}A.msg="\u2717 "+(P.error||"save failed")}return D(),P.ok};y.querySelector("form").addEventListener("submit",async S=>{S.preventDefault(),await ht(k.value)&&(k.value="",y.close())});let _t=async()=>{let S=null;try{S=sessionStorage.getItem(l)}catch{}S&&await ht(S)||(y.showModal(),k.focus())};h.add({save:_t},"save").name("\u{1F4BE} save to site").domElement.classList.add("kd-go");var w=h.add(A,"msg").name("site").disable()}let v=null,f=e?e+":hidden":null,x=l=>{if(h.domElement.style.display=l?"none":"",f)try{l?localStorage.setItem(f,"1"):localStorage.removeItem(f)}catch{}},m=l=>{!l.shiftKey||l.key.toLowerCase()!=="k"||l.ctrlKey||l.metaKey||l.altKey||/input|textarea|select/i.test(l.target.tagName)||l.target.isContentEditable||x(h.domElement.style.display!=="none")};addEventListener("keydown",m),h.add({hide:()=>x(!0)},"hide").name("\u{1F648} hide panel (Shift+K = back)");try{(i||f&&localStorage.getItem(f))&&(h.domElement.style.display="none")}catch{}let p={base:"Desktop",991:"\u2264 991 tablet",767:"\u2264 767 mobile landscape",479:"\u2264 479 mobile"},b={bp:"",size:s.w,pin:s.pin,where:""},_=l=>s.from(l)===s.bp?"set here":`from ${p[s.from(l)]}`,$=h.addFolder("This breakpoint"),wt=$.add(b,"bp").name("editing").disable(),rt=$.add(b,"size",60,700,1).name("size (px)").onChange(l=>{s.setSize(l),C()}),at=$.add(b,"pin",{"stay on screen":"screen","scroll with the page":"page"}).name("when scrolling").onChange(l=>{s.setPin(l),C()}),At=$.add(b,"where").name("position").disable();$.add({put:()=>{s.resetSpots(),C()}},"put").name("\u21BA back to the start spot");let kt=$.add({clear:()=>{s.clearHere(),C()}},"clear").name("\u21BA clear this breakpoint (inherit bigger)");function C(){let l=s.bp;b.bp=`${p[l]} (window ${innerWidth}px)`,b.size=Math.round(s.w),b.pin=s.pin,b.where=`drag him \xB7 ${_("positions")}`,rt.name(`size (px) \xB7 ${_("size")}`),at.name(`when scrolling \xB7 ${_("pin")}`),kt.enable(l!=="base"),[wt,rt,at,At].forEach(A=>A.updateDisplay())}s.onBp=C,C();let Et=C,B=h.addFolder("Krangs");B.add(n,"style",{"Video render":"video",Cartoon:"toon"}).name("style").onChange(l=>s.field?.setStyle(l)),B.add(n,"arms",{"rubber hose":"hose","original mesh":"mesh"}).name("arms").onChange(l=>s.field?.setArms(l)),B.add(n,"bpm",60,160,1).name("groove bpm").onChange(l=>s.field?.setBpm(l)),B.add(n,"lookAt",{"the cursor":"cursor","tagged things (data-attention)":"tagged"}).name("they point at").onChange(()=>s.startField());let M=n.look,lt=0,I=()=>{clearTimeout(lt),lt=setTimeout(()=>s.setLook({...M}),60)},z=h.addFolder("Look");z.addColor(M,"brain").name("skin colour").onChange(I),z.add(M,"toonBands",2,6,1).name("shade bands (cartoon)").onChange(I),z.add(M,"toonShadow",0,255,1).name("shadow brightness").onChange(I),z.add(M,"outline",0,10,.1).name("outline (cartoon)").onChange(I),z.addColor(M,"outlineColor").name("outline colour").onChange(I),z.close();let F=h.addFolder("Dragging");F.add(n,"throw").name("throwable"),F.add(n,"bounce",0,.95,.05).name("edge bounciness"),F.add(n,"whoa").name('"whoa!" when picked up'),F.add(n,"remember").name("remember visitor's spots").onChange(l=>l?s.save():s.forget()),F.add(n,"z",1,2147483e3,1).name("z-index (above page)").onFinishChange(l=>{s.setZ(l),h.domElement.style.zIndex=l+10,v&&(v.style.zIndex=l+10)}),F.close();let R=h.addFolder("Start");R.add(n,"start",{"bottom right":"bottom-right","bottom left":"bottom-left","top right":"top-right","top left":"top-left",centre:"center",random:"random"}).name("start spot").onChange(()=>{a.spots||(s.resetSpots(),C())}),R.add(a,"spots").name("code keeps where I put him"),R.close();let Y=0;if(e){let l=()=>JSON.stringify(n),A="",y=()=>{let D=l();if(D!==A){A=D;try{localStorage.setItem(e,D)}catch{}}};Y=setInterval(y,500),addEventListener("pagehide",y);let k=()=>{clearInterval(Y),removeEventListener("pagehide",y);try{localStorage.removeItem(e)}catch{}s.forget(),location.reload()};h.add({reset:k},"reset").name(t==="tool"?"\u21BA undo tweaks (back to the embed code)":"\u21BA reset everything")}return{gui:h,destroy(){clearInterval(Y),removeEventListener("keydown",m),s.onBp=null,h.destroy(),d.remove(),v?.remove()}}}var mt=[991,767,479],jt=.82,Wt=.25;async function bt(s){if(!s)return null;try{let t=new AbortController,e=setTimeout(()=>t.abort(),2500),i=await fetch(`${X}/s/${encodeURIComponent(s)}`,{signal:t.signal,cache:"no-store"});return clearTimeout(e),i.ok?await i.json():null}catch{return null}}async function vt(s,t,e){try{let i=await fetch(`${X}/s/${encodeURIComponent(s)}`,{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+e},body:JSON.stringify(t)});return await i.json().catch(()=>({error:"HTTP "+i.status}))}catch{return{error:"could not reach the save server"}}}var Kt=null;function xt(s=J){return window.KrangField?.version>=5?Promise.resolve(window.KrangField):Kt??(Kt=new Promise((t,e)=>{let i=document.createElement("script");i.src=s,i.onload=()=>window.KrangField?.version>=5?t(window.KrangField):e(new Error("Krang Draggable needs krang-field.js v5 or newer")),i.onerror=()=>e(new Error("Could not load the Krang engine: "+s)),document.head.appendChild(i)}))}var Jt=`
.kd-handle{position:absolute;left:0;top:0;pointer-events:auto;cursor:grab;touch-action:none;border-radius:46% 46% 40% 40%;
  -webkit-tap-highlight-color:transparent;outline:none}
.kd-handle:focus-visible{box-shadow:0 0 0 3px rgba(255,255,255,.9),0 0 0 6px rgba(42,13,42,.8)}
.kd-handle.kd-held{cursor:grabbing}
html.kd-dragging,html.kd-dragging *{cursor:grabbing!important;user-select:none!important}`,ft=!1,nt=class{constructor(t,e,i,n=0){if(this.slot=n,this.S=t,this.KF=e,this.configEl=i,this.handles=[],this.pts=[],this.order=[],this.flings=new Map,this.key="krang.draggable:"+location.pathname+(n?"#"+n:""),!ft){let r=document.createElement("style");r.textContent=Jt,document.head.appendChild(r),ft=!0}this.stage=document.createElement("div"),this.stage.className="kd-stage",this.stage.setAttribute("aria-hidden","true"),document.body.appendChild(this.stage),this.layer=document.createElement("div"),this.layer.className="kd-layer",document.body.appendChild(this.layer),this.applyLayers(),this.onResize=()=>this.refresh(),addEventListener("resize",this.onResize),this.onScroll=()=>{this.pin==="page"&&this.pts.forEach((r,o)=>this.place(o))}}get bp(){let t=innerWidth;return t<=479?"479":t<=767?"767":t<=991?"991":"base"}eff(t){let e=this.S[t];for(let i of mt){let n=this.S.bp?.[i];innerWidth<=i&&n&&n[t]!=null&&(e=n[t])}return e}from(t){let e="base";for(let i of mt){let n=this.S.bp?.[i];innerWidth<=i&&n&&n[t]!=null&&(e=String(i))}return e}setHere(t,e){var n,r;let i=this.bp;i==="base"?this.S[t]=e:((n=this.S).bp??(n.bp={}),((r=this.S.bp)[i]??(r[i]={}))[t]=e)}clearHere(){let t=this.bp;t!=="base"&&this.S.bp&&delete this.S.bp[t],this.refresh(!0)}get pin(){return this.eff("pin")}refresh(t){if(this.dragging)return;let e=this.bp;if(!t&&e===this.lastBp&&this.pin===this.lastPin){this.pts.forEach(n=>this.clamp(n)),this.placeAll(),this.onBp?.();return}this.lastBp=e,this.lastPin=this.pin,this.flings.clear(),this.applyLayers();let i=this.remembered()||this.eff("positions")||[];this.pts=this.pts.map((n,r)=>this.fromSpot(i[r])||this.startSpot(r)),this.placeAll(),this.onBp?.()}commit(){this.setHere("positions",this.spots()),this.save(),this.onBp?.()}get w(){return this.eff("size")}get h(){return this.w*jt}bounds(){if(this.pin==="screen")return{x0:0,y0:0,x1:innerWidth,y1:innerHeight};let t=document.documentElement;return{x0:0,y0:0,x1:Math.max(t.scrollWidth,innerWidth),y1:Math.max(t.scrollHeight,innerHeight)}}clamp(t){let e=this.bounds(),i=this.w/2,n=this.h/2;return t.x=Math.min(Math.max(t.x,e.x0+i),Math.max(e.x0+i,e.x1-i)),t.y=Math.min(Math.max(t.y,e.y0+n),Math.max(e.y0+n,e.y1-n)),t}origin(){if(this.pin==="screen")return{x:0,y:0};let t=this.layer.getBoundingClientRect();return{x:t.left+scrollX,y:t.top+scrollY}}place(t,e=this.origin()){let i=this.pts[t],n=this.handles[t];!i||!n||(n.style.width=this.w+"px",n.style.height=this.h+"px",n.style.transform=`translate(${i.x-this.w/2-e.x}px,${i.y-this.h/2-e.y}px)`)}placeAll(){let t=this.origin();this.pts.forEach((e,i)=>this.place(i,t))}toPin(t,e){return this.pin==="page"?{x:t+scrollX,y:e+scrollY}:{x:t,y:e}}applyLayers(){let t=this.S.z;this.stage.style.cssText=`position:fixed;inset:0;pointer-events:none;z-index:${t}`,this.layer.style.cssText=this.pin==="screen"?`position:fixed;inset:0;pointer-events:none;z-index:${t+1}`:`position:absolute;left:0;top:0;width:0;height:0;overflow:visible;z-index:${t+1}`}startSpot(t,e=this.S.count){let i=innerWidth,n=innerHeight,r=this.w,o=this.h,a=r*Wt+12,d=r*1.05,u=this.S.start;t+=this.slot;let c,g;if(u==="random")c=a+r/2+Math.random()*Math.max(0,i-2*a-r),g=a+o/2+Math.random()*Math.max(0,n-2*a-o);else if(u==="center")c=i/2+(t-(e-1)/2)*d,g=n/2;else{let w=u.endsWith("right"),v=u.startsWith("bottom");c=w?i-a-r/2-t*d:a+r/2+t*d,g=v?n-a-o/2:a+o/2}let h=this.pin==="page"?{x:c+scrollX,y:g+scrollY}:{x:c,y:g};return this.clamp(h)}spots(){let t=this.bounds();return this.pts.map(e=>this.pin==="screen"?[+(e.x/innerWidth).toFixed(3),+(e.y/innerHeight).toFixed(3)]:[+(e.x/t.x1).toFixed(3),Math.round(e.y)])}fromSpot(t){if(!Array.isArray(t)||t.length<2)return null;let e=this.bounds();return this.clamp(this.pin==="screen"?{x:t[0]*innerWidth,y:t[1]*innerHeight}:{x:t[0]*e.x1,y:t[1]})}remembered(){if(!this.S.remember)return null;try{let t=JSON.parse(localStorage.getItem(this.key)||"null");return t&&t.pin===this.pin?t.spots:null}catch{return null}}save(){if(this.S.remember)try{localStorage.setItem(this.key,JSON.stringify({pin:this.pin,spots:this.spots()}))}catch{}}forget(){try{localStorage.removeItem(this.key)}catch{}}setCount(t){t=Math.max(1,Math.min(12,Math.round(t))),this.S.count=t;let e=this.remembered()||this.eff("positions")||[];for(this.lastBp=this.bp,this.lastPin=this.pin;this.handles.length<t;){let i=this.handles.length;this.pts.push(this.fromSpot(e[i])||this.startSpot(i,t)),this.handles.push(this.makeHandle(i)),this.order.push(i)}for(;this.handles.length>t;){let i=this.handles.length-1;this.handles.pop().remove(),this.pts.pop(),this.flings.delete(i),this.order=this.order.filter(n=>n!==i)}this.restack(),this.placeAll()}resetSpots(){this.flings.clear(),this.forget(),this.pts=this.pts.map((t,e)=>this.startSpot(e)),this.placeAll(),this.setHere("positions",this.bp==="base"?null:this.spots())}restack(){this.order.forEach((t,e)=>{this.handles[t]&&(this.handles[t].dataset.krangZ=e+1)})}toFront(t){this.order=this.order.filter(e=>e!==t).concat(t),this.restack()}makeHandle(t){let e=document.createElement("div");e.className="kd-handle",e.tabIndex=0,e.setAttribute("role","button"),e.setAttribute("aria-label","Krang: drag me around (arrow keys move me)"),this.layer.appendChild(e);let i=null,n=()=>this.handles.indexOf(e);e.addEventListener("pointerdown",o=>{if(o.button>0)return;o.preventDefault();let a=n(),d=this.pts[a],u=this.toPin(o.clientX,o.clientY);this.flings.delete(a),i={id:o.pointerId,dx:u.x-d.x,dy:u.y-d.y,vx:0,vy:0,t:performance.now()},e.setPointerCapture(o.pointerId),e.classList.add("kd-held"),document.documentElement.classList.add("kd-dragging"),this.S.whoa&&e.setAttribute("data-krang-held",""),this.toFront(a),this.dragging=!0}),e.addEventListener("pointermove",o=>{if(!i||o.pointerId!==i.id)return;let a=n(),d=this.pts[a],u=this.toPin(o.clientX,o.clientY),c=performance.now(),g=Math.max(1,c-i.t)/1e3,h=u.x-i.dx,w=u.y-i.dy,v=Math.min(1,g*18);i.vx+=((h-d.x)/g-i.vx)*v,i.vy+=((w-d.y)/g-i.vy)*v,i.t=c,d.x=h,d.y=w,this.clamp(d),this.place(a)});let r=o=>{if(!i||o.pointerId!==i.id)return;let a=n();e.classList.remove("kd-held"),e.removeAttribute("data-krang-held"),document.documentElement.classList.remove("kd-dragging");let d=performance.now()-i.t>90;this.dragging=!1,this.S.throw&&!d&&Math.hypot(i.vx,i.vy)>60?this.fling(a,i.vx,i.vy):this.commit(),i=null};return e.addEventListener("pointerup",r),e.addEventListener("pointercancel",r),e.addEventListener("keydown",o=>{let a={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[o.key];if(!a)return;o.preventDefault();let d=n(),u=this.pts[d],c=o.shiftKey?80:20;u.x+=a[0]*c,u.y+=a[1]*c,this.clamp(u),this.place(d),this.commit()}),e}fling(t,e,i){let r=Math.hypot(e,i);if(r>4e3&&(e*=4e3/r,i*=4e3/r),this.flings.set(t,{vx:e,vy:i}),this.flingRaf)return;let o=performance.now(),a=d=>{let u=Math.min(.05,(d-o)/1e3);o=d;let c=this.bounds(),g=this.w/2,h=this.h/2,w=this.S.bounce;for(let[v,f]of this.flings){let x=this.pts[v];if(!x){this.flings.delete(v);continue}x.x+=f.vx*u,x.y+=f.vy*u,x.x<c.x0+g&&(x.x=c.x0+g,f.vx=Math.abs(f.vx)*w),x.x>c.x1-g&&(x.x=c.x1-g,f.vx=-Math.abs(f.vx)*w),x.y<c.y0+h&&(x.y=c.y0+h,f.vy=Math.abs(f.vy)*w),x.y>c.y1-h&&(x.y=c.y1-h,f.vy=-Math.abs(f.vy)*w);let m=Math.exp(-2.6*u);f.vx*=m,f.vy*=m,this.place(v),Math.hypot(f.vx,f.vy)<25&&(this.flings.delete(v),this.commit())}this.flingRaf=this.flings.size?requestAnimationFrame(a):0};this.flingRaf=requestAnimationFrame(a)}setSize(t){this.setHere("size",t),this.resized()}resized(){this.pts.forEach(t=>this.clamp(t)),this.placeAll()}setPin(t){if(t===this.pin)return;this.flings.clear();let e=t==="page"?scrollX:-scrollX,i=t==="page"?scrollY:-scrollY;this.setHere("pin",t),this.lastPin=t,this.pts.forEach(n=>{n.x+=e,n.y+=i,this.clamp(n)}),this.applyLayers(),this.placeAll(),this.commit()}setZ(t){this.S.z=t,this.applyLayers()}setLook(t){Object.assign(this.S.look,t),this.field?.setLook({...this.S.look})}async startField(){this.field?.dispose();let t=this.S;return this.field=await this.KF.create({container:this.stage,anchors:()=>this.handles,style:t.style,bpm:t.bpm,arms:t.arms,lines:!1,cell:t.size,look:{...t.look},attentionSelector:t.lookAt==="tagged"?"[data-attention], .attentionThing":"[data-krang-look-nowhere]"}),this.field}async start(){return this.setCount(this.S.count),addEventListener("scroll",this.onScroll,{passive:!0}),await this.startField(),this}snippet({tool:t,spots:e}){return U(this.S,{tool:t,spots:e})}saveToSite(t,e,i){return vt(t,e,i)}destroy(){this.field?.dispose(),cancelAnimationFrame(this.flingRaf),removeEventListener("resize",this.onResize),removeEventListener("scroll",this.onScroll),this.stage.remove(),this.layer.remove(),this.panel?.destroy(),this.configEl&&(this.configEl.__krangDraggable=null)}};async function yt(s,{settings:t,mode:e,engine:i,persistKey:n}={}){if(s?.__krangDraggable)return s.__krangDraggable;let r=s?Math.max(0,[...document.querySelectorAll("[data-krang-draggable]")].indexOf(s)):0,o=t?{...O(E),...t,look:{...E.look,...t.look},bp:t.bp??O(E.bp)}:s?G(s):O(E),a=s?.dataset.tool;if(e??(e=a!=null&&a!=="off"&&a!=="false"?"tool":null),e==="tool"&&s&&!n){let c=JSON.stringify({...s.dataset,tool:"",slot:r}),g=5381;for(let h=0;h<c.length;h++)g=g*33+c.charCodeAt(h)>>>0;n="krang.draggable.tool:"+g.toString(36)}let d=c=>{c&&typeof c=="object"&&(o={...o,...c,look:{...o.look,...c.look},id:o.id})},u=(async()=>{let[c,g]=await Promise.all([xt(i||s?.dataset.engine||J),bt(o.id)]);if(d(g),n&&e==="tool")try{d(JSON.parse(localStorage.getItem(n)||"null"))}catch{}let h=new nt(o,c,s,r);return await h.start(),e&&(h.panel=gt(h,{mode:e,persistKey:n,startHidden:a==="hidden"})),h})();return s&&(s.__krangDraggable=u),u}function ot(s=document){return Promise.all([...s.querySelectorAll("[data-krang-draggable]")].map(t=>yt(t).catch(e=>console.error(e))))}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",()=>ot()):ot();return Ft(Xt);})();
