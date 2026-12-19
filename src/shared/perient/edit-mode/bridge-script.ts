// Adapted from nexu-io/open-design (Apache-2.0). Copyright 2026 Open Design contributors.
// Modified for Perient (2026): adapted to Electron webview / React 19 / Tailwind v4 tokens.
// See resources/licenses/open-design/LICENSE for full license text.

import { parseBridgeConsoleMessage, PERIENT_BRIDGE_PREFIX } from './bridge-parser'
import { PERIENT_OVERRIDES_STYLE_ID } from './source-patches'
import { MANUAL_EDIT_STYLE_PROPS, type StudioToolMode } from './types'

export { parseBridgeConsoleMessage, PERIENT_BRIDGE_PREFIX }

const BRIDGE_STYLE_ID = 'perient-studio-bridge-style'
const BRIDGE_ROOT_ATTR = 'data-perient-studio-ui'

const BRIDGE_CSS = [
  '.ps-box{position:fixed;pointer-events:none;z-index:2147483645;box-sizing:border-box;display:none;}',
  '.ps-hover{border:1px solid #0f4f78;background:rgba(12,55,35,0.06);}',
  '.ps-select{border:1.5px solid #0f4f78;box-shadow:0 0 0 1px rgba(255,255,255,0.75);}',
  '.ps-tag{position:absolute;top:-19px;left:-1px;background:#0f4f78;color:#f6f9fc;font:600 10px/1.2 ui-monospace,monospace;padding:2px 5px;border-radius:3px;white-space:nowrap;}',
  '.ps-guide{position:fixed;pointer-events:none;z-index:2147483646;background:#c25b1c;}',
  '.ps-glabel{position:fixed;pointer-events:none;z-index:2147483646;background:#c25b1c;color:#fff;font:600 9px/1 ui-monospace,monospace;padding:1px 3px;border-radius:2px;}'
].join('\n')

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/<\//g, '<\\/')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

const BRIDGE_BODY_LINES = [
  'function emit(payload){try{console.debug(PREFIX+JSON.stringify(Object.assign({},payload,{nonce:NONCE})));}catch(_){}}',
  'function isUi(el){return !!(el&&el.nodeType===1&&(el.hasAttribute(UI_ATTR)||(el.closest&&el.closest("["+UI_ATTR+"]"))));}',
  'function isActive(){return mode==="select"||mode==="edit"||mode==="comment";}',
  'function domPath(el){var p=[],n=el;while(n&&n!==document.body&&n!==document.documentElement){var par=n.parentElement;if(!par)break;var kids=Array.prototype.filter.call(par.children,function(c){return !isUi(c);});var i=kids.indexOf(n);p.unshift(i<0?0:i);n=par;}return p.length?"path-"+p.join("-"):"path-body";}',
  'function ensureId(el){var e=el.getAttribute("data-perient-id");if(e)return e;var p=domPath(el);el.setAttribute("data-perient-id",p);return p;}',
  'function selectorOf(el){var tag=(el.tagName||"div").toLowerCase();if(el.id&&/^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(el.id))return tag+"#"+el.id;var cls=typeof el.className==="string"?el.className.trim().split(/\\s+/).filter(function(c){return /^[a-zA-Z_-][a-zA-Z0-9_-]*$/.test(c);}).slice(0,2):[];return cls.length?tag+"."+cls.join("."):tag+"[data-perient-id=\\""+ensureId(el)+"\\"]";}',
  'function rectOf(el){var r=el.getBoundingClientRect();return{x:Math.round(r.left),y:Math.round(r.top),width:Math.round(r.width),height:Math.round(r.height)};}',
  'function isLeaf(el){return el.children.length===0&&((el.textContent||"").trim().length>0);}',
  'function kindOf(el){var t=(el.tagName||"").toLowerCase();if(t==="a")return"link";if(t==="img")return"image";return isLeaf(el)?"text":"container";}',
  'function labelOf(el){var t=(el.tagName||"el").toLowerCase();if(el.id)return t+"#"+el.id;var c=typeof el.className==="string"?el.className.trim().split(/\\s+/).filter(Boolean)[0]:"";return c?t+"."+c:t;}',
  'function snapOf(el){var cs=window.getComputedStyle(el),st={};for(var i=0;i<STYLE_PROPS.length;i++){var k=STYLE_PROPS[i];st[k]=(el.style&&el.style[k])||cs[k]||"";}var d=cs.display||"",leaf=isLeaf(el),raw=el.textContent||"";return{id:ensureId(el),selector:selectorOf(el),path:domPath(el),tagName:(el.tagName||"div").toLowerCase(),className:typeof el.className==="string"?el.className:"",label:labelOf(el),kind:kindOf(el),text:leaf?raw.slice(0,32768):raw.trim().slice(0,240),isTextLeaf:leaf,rect:rectOf(el),styles:st,isLayoutContainer:d.indexOf("flex")>=0||d.indexOf("grid")>=0};}',
  'function textCtx(el){var q=(el.textContent||"").replace(/\\s+/g," ").trim().slice(0,120);var pt=((el.parentElement&&el.parentElement.textContent)||"").replace(/\\s+/g," ").trim();var at=q?pt.indexOf(q):-1;return{textQuote:q,textPrefix:at>0?pt.slice(Math.max(0,at-32),at).trim():"",textSuffix:at>=0?pt.slice(at+q.length,at+q.length+32).trim():""};}',
  'function mkBox(cls){var b=document.createElement("div");b.className="ps-box "+cls;var t=document.createElement("span");t.className="ps-tag";b.appendChild(t);return{box:b,tag:t};}',
  'var styleEl=document.createElement("style");styleEl.id=STYLE_ID;styleEl.setAttribute(UI_ATTR,"1");styleEl.textContent=CSS_TEXT;(document.head||document.documentElement).appendChild(styleEl);',
  'var root=document.createElement("div");root.setAttribute(UI_ATTR,"1");var hv=mkBox("ps-hover"),sl=mkBox("ps-select"),gw=document.createElement("div");gw.setAttribute(UI_ATTR,"1");root.appendChild(hv.box);root.appendChild(sl.box);root.appendChild(gw);(document.body||document.documentElement).appendChild(root);',
  'function place(o,el){if(!el||!el.isConnected||!isActive()){o.box.style.display="none";return;}var r=el.getBoundingClientRect();o.box.style.display="block";o.box.style.left=r.left+"px";o.box.style.top=r.top+"px";o.box.style.width=r.width+"px";o.box.style.height=r.height+"px";o.tag.textContent=labelOf(el)+" "+Math.round(r.width)+"x"+Math.round(r.height);}',
  'function addGuide(x,y,w,h,v){if(v<=0)return;var l=document.createElement("div");l.className="ps-guide";l.style.left=x+"px";l.style.top=y+"px";l.style.width=Math.max(1,w)+"px";l.style.height=Math.max(1,h)+"px";var lb=document.createElement("div");lb.className="ps-glabel";lb.textContent=Math.round(v)+"px";lb.style.left=(x+w/2-10)+"px";lb.style.top=(y+h/2-6)+"px";gw.appendChild(l);gw.appendChild(lb);}',
  'function syncGuides(){gw.textContent="";if(!altHeld||!sel||!hov||sel===hov||!sel.isConnected||!hov.isConnected)return;var a=sel.getBoundingClientRect(),b=hov.getBoundingClientRect();var my=(Math.max(a.top,b.top)+Math.min(a.bottom,b.bottom))/2||(a.top+a.height/2);var mx=(Math.max(a.left,b.left)+Math.min(a.right,b.right))/2||(a.left+a.width/2);if(b.left>=a.right)addGuide(a.right,my,b.left-a.right,1,b.left-a.right);else if(a.left>=b.right)addGuide(b.right,my,a.left-b.right,1,a.left-b.right);if(b.top>=a.bottom)addGuide(mx,a.bottom,1,b.top-a.bottom,b.top-a.bottom);else if(a.top>=b.bottom)addGuide(mx,b.bottom,1,a.top-b.bottom,a.top-b.bottom);if(b.left>=a.left&&b.right<=a.right&&b.top>=a.top&&b.bottom<=a.bottom){addGuide(a.left,b.top+b.height/2,b.left-a.left,1,b.left-a.left);addGuide(b.right,b.top+b.height/2,a.right-b.right,1,a.right-b.right);addGuide(b.left+b.width/2,a.top,1,b.top-a.top,b.top-a.top);addGuide(b.left+b.width/2,b.bottom,1,a.bottom-b.bottom,a.bottom-b.bottom);}}',
  'function sync(){place(hv,hov===sel?null:hov);place(sl,sel);syncGuides();}',
  'function finishText(commit){if(!editEl)return;var el=editEl;editEl=null;el.removeAttribute("contenteditable");var nxt=(el.textContent||"").trim();if(!commit){el.textContent=editOrig;return;}if(nxt!==editOrig)emit({type:"text-commit",targetId:ensureId(el),selector:selectorOf(el),value:nxt});}',
  'function pick(ev){var t=ev.target;return(!t||t.nodeType!==1||isUi(t)||t===document.documentElement||t===document.body)?null:t;}',
  'function onMove(ev){altHeld=!!ev.altKey;if(!isActive()||editEl)return;hov=pick(ev);sync();}',
  'function onClick(ev){if(!isActive()||editEl)return;var t=pick(ev);if(!t)return;ev.preventDefault();ev.stopPropagation();if(mode==="comment"){var r=t.getBoundingClientRect(),c=textCtx(t);emit({type:"comment-pin",pin:{elementId:ensureId(t),selector:selectorOf(t),path:domPath(t),label:labelOf(t),textQuote:c.textQuote,textPrefix:c.textPrefix,textSuffix:c.textSuffix,relX:r.width>0?Number(((ev.clientX-r.left)/r.width).toFixed(3)):0.5,relY:r.height>0?Number(((ev.clientY-r.top)/r.height).toFixed(3)):0.5,rect:rectOf(t)}});return;}sel=t;state.selectedId=ensureId(t);emit({type:"select",element:snapOf(t)});sync();}',
  'function onDbl(ev){if(mode!=="edit")return;var t=pick(ev);if(!t||!isLeaf(t))return;ev.preventDefault();ev.stopPropagation();editEl=t;editOrig=(t.textContent||"").trim();try{t.setAttribute("contenteditable","plaintext-only");}catch(_){t.setAttribute("contenteditable","true");}t.focus();}',
  'function onKeyDown(ev){if(ev.key==="Alt"){altHeld=true;syncGuides();}if(!editEl)return;if(ev.key==="Enter"&&!ev.shiftKey){ev.preventDefault();finishText(true);}else if(ev.key==="Escape"){ev.preventDefault();finishText(false);}}',
  'function onKeyUp(ev){if(ev.key==="Alt"){altHeld=false;syncGuides();}}',
  'function onBlur(){finishText(true);}',
  'document.addEventListener("pointermove",onMove,true);document.addEventListener("click",onClick,true);document.addEventListener("dblclick",onDbl,true);document.addEventListener("blur",onBlur,true);window.addEventListener("keydown",onKeyDown,true);window.addEventListener("keyup",onKeyUp,true);window.addEventListener("scroll",sync,true);window.addEventListener("resize",sync,true);',
  'window.__perientStudio={setMode:function(n){finishText(true);mode=n;state.mode=n;if(!isActive())hov=null;sync();},applyText:function(id,val){var list=document.querySelectorAll("[data-perient-id]");for(var i=0;i<list.length;i++){if(list[i].getAttribute("data-perient-id")===id&&list[i].children.length===0){list[i].textContent=String(val);sync();return;}}},scanAnchors:function(){var all=document.querySelectorAll("[data-perient-id],h1,h2,h3,h4,p,a,button,label,li,span,section,article,header,main,footer,img"),out=[];for(var i=0;i<all.length&&out.length<250;i++){var el=all[i];if(isUi(el))continue;var c=textCtx(el);out.push({elementId:el.getAttribute("data-perient-id")||domPath(el),selector:selectorOf(el),path:domPath(el),textQuote:c.textQuote,textPrefix:c.textPrefix,textSuffix:c.textSuffix,rect:rectOf(el)});}emit({type:"anchors",candidates:out});},getState:function(){return Object.assign({},state);},destroy:function(){finishText(false);document.removeEventListener("pointermove",onMove,true);document.removeEventListener("click",onClick,true);document.removeEventListener("dblclick",onDbl,true);document.removeEventListener("blur",onBlur,true);window.removeEventListener("keydown",onKeyDown,true);window.removeEventListener("keyup",onKeyUp,true);window.removeEventListener("scroll",sync,true);window.removeEventListener("resize",sync,true);if(root.parentNode)root.parentNode.removeChild(root);if(styleEl.parentNode)styleEl.parentNode.removeChild(styleEl);var ov=document.getElementById(OVERRIDES_ID);if(ov&&ov.tagName==="STYLE"&&ov.hasAttribute(UI_ATTR)&&ov.parentNode)ov.parentNode.removeChild(ov);var ov2=document.querySelector("style["+UI_ATTR+"-overrides]");if(ov2&&ov2.parentNode)ov2.parentNode.removeChild(ov2);delete window.__perientStudio;}};',
  'emit({type:"ready"});return true;'
]

/** Build a self-contained Electron webview bridge script with clean teardown and nonce tagging. */
export function buildPerientEditBridgeScript(
  nonce: string,
  initialMode: StudioToolMode = 'edit'
): string {
  const header = [
    '(function(){',
    `var NONCE=${safeJson(nonce)};`,
    `var PREFIX=${safeJson(PERIENT_BRIDGE_PREFIX)};`,
    `var OVERRIDES_ID=${safeJson(PERIENT_OVERRIDES_STYLE_ID)};`,
    `var STYLE_ID=${safeJson(BRIDGE_STYLE_ID)};`,
    `var UI_ATTR=${safeJson(BRIDGE_ROOT_ATTR)};`,
    `var CSS_TEXT=${safeJson(BRIDGE_CSS)};`,
    `var STYLE_PROPS=${safeJson(MANUAL_EDIT_STYLE_PROPS)};`,
    'if(window.__perientStudio&&typeof window.__perientStudio.destroy==="function"){window.__perientStudio.destroy();}',
    `var mode=${safeJson(initialMode)},sel=null,hov=null,editEl=null,editOrig="",altHeld=false,state={mode:mode,selectedId:null};`
  ]
  return [...header, ...BRIDGE_BODY_LINES, '})();'].join('\n')
}

/** Build a script that installs or updates `#perient-manual-edit-overrides` via textContent. */
export function buildApplyOverridesScript(cssText: string): string {
  const attr = safeJson(BRIDGE_ROOT_ATTR)
  return `(function(){var id=${safeJson(PERIENT_OVERRIDES_STYLE_ID)},css=${safeJson(cssText)},attr=${attr},byId=document.getElementById(id),el=(byId&&byId.tagName==="STYLE"&&byId.hasAttribute(attr))?byId:document.querySelector("style["+attr+"-overrides]");if(!css){if(el&&el.parentNode)el.parentNode.removeChild(el);return;}if(!el){el=document.createElement("style");if(!byId)el.id=id;el.setAttribute(attr,"1");el.setAttribute(attr+"-overrides","1");(document.head||document.documentElement).appendChild(el);}el.textContent=css;})();`
}

export function buildSetBridgeModeScript(mode: StudioToolMode): string {
  return `(function(){if(window.__perientStudio)window.__perientStudio.setMode(${safeJson(mode)});})();`
}

export function buildApplyTextScript(targetId: string, value: string): string {
  return `(function(){if(window.__perientStudio)window.__perientStudio.applyText(${safeJson(targetId)},${safeJson(value)});})();`
}

export function buildScanAnchorsScript(): string {
  return '(function(){if(window.__perientStudio)window.__perientStudio.scanAnchors();})();'
}

export function buildDestroyBridgeScript(): string {
  return '(function(){if(window.__perientStudio)window.__perientStudio.destroy();})();'
}
