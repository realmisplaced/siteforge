/**
 * Script and styles added to the live preview only (never to published sites).
 * They let the editor select sections and edit text right on the page.
 * Loaded as same-origin files, so the page keeps its strict security policy.
 */

export const BRIDGE_CSS = `
.reveal{opacity:1!important;transform:none!important}
[data-sf-section]{cursor:default}
[data-sf-section]:hover{outline:2px dashed rgba(99,102,241,.6);outline-offset:-2px}
[data-sf-section].sf-selected{outline:3px solid #6366f1;outline-offset:-3px}
[data-sf-hidden]{opacity:.3}
[data-sf-edit]{cursor:text;border-radius:3px}
[data-sf-edit]:hover{box-shadow:0 0 0 2px rgba(99,102,241,.4)}
[data-sf-edit][contenteditable]{outline:none;box-shadow:0 0 0 2px #6366f1;background:rgba(99,102,241,.1)}
[data-sf-edit]:empty::before{content:"Type here";opacity:.45}
[data-sf-image]{cursor:pointer}
[data-sf-image]:hover::after{content:"Click to change picture";position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.5);color:#fff;font:600 14px system-ui,sans-serif;z-index:3}
[data-sf-placeholder]::before{content:"Add your photo";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.88);color:#111;font:600 12px system-ui,sans-serif;white-space:nowrap;z-index:2}
.hero__bg [data-sf-placeholder]::before{top:auto;bottom:16px;left:auto;right:16px;transform:none}
`;

export const BRIDGE_JS = `(function(){
"use strict";
var top=window.parent;
if(top===window){return}
var selected=null;
var NL=String.fromCharCode(10);
function send(m){m.sf=true;top.postMessage(m,location.origin)}
function closest(el,sel){return el&&el.closest?el.closest(sel):null}
function select(sec,tell){
if(selected){selected.classList.remove("sf-selected")}
selected=sec;
if(sec){sec.classList.add("sf-selected");if(tell){send({type:"select",section:sec.getAttribute("data-sf-section")})}}
}
function finish(el,original,cancel){
el.removeAttribute("contenteditable");
if(cancel){el.textContent=original;return}
var value=(el.innerText||"").split(NL+NL+NL).join(NL+NL).trim();
if(value===original.trim()){return}
var sec=closest(el,"[data-sf-section]");
if(sec){send({type:"edit",section:sec.getAttribute("data-sf-section"),path:el.getAttribute("data-sf-edit"),value:value})}
}
function startEdit(el){
if(el.isContentEditable){return}
var original=el.innerText||"";
var multi=el.classList.contains("prose");
el.setAttribute("contenteditable","plaintext-only");
if(!el.isContentEditable){el.setAttribute("contenteditable","true")}
el.focus();
var done=false;
function end(cancel){if(done){return}done=true;el.removeEventListener("blur",onBlur);el.removeEventListener("keydown",onKey);el.removeEventListener("paste",onPaste);finish(el,original,cancel)}
function onBlur(){end(false)}
function onKey(e){
if(e.key==="Escape"){e.preventDefault();end(true);el.blur()}
else if(e.key==="Enter"&&!multi){e.preventDefault();el.blur()}
}
function onPaste(e){
e.preventDefault();
var text=(e.clipboardData||window.clipboardData).getData("text/plain");
if(!multi){text=text.split(NL).join(" ")}
var s=window.getSelection();
if(s&&s.rangeCount){s.deleteFromDocument();s.getRangeAt(0).insertNode(document.createTextNode(text));s.collapseToEnd()}
}
el.addEventListener("blur",onBlur);
el.addEventListener("keydown",onKey);
el.addEventListener("paste",onPaste);
}
document.addEventListener("click",function(e){
var t=e.target;
var link=closest(t,"a");
var sec=closest(t,"[data-sf-section]");
var img=closest(t,"[data-sf-image]");
var ed=closest(t,"[data-sf-edit]");
if(closest(t,"form")&&closest(t,"button")){e.preventDefault()}
if(sec){
if(link){e.preventDefault()}
if(sec!==selected){select(sec,true)}
if(img){send({type:"image",section:sec.getAttribute("data-sf-section"),path:img.getAttribute("data-sf-image")});return}
if(ed){startEdit(ed)}
return;
}
if(link){
var href=link.getAttribute("href")||"";
if(href.indexOf(":")>=0){e.preventDefault()}
}
},true);
document.addEventListener("submit",function(e){e.preventDefault()},true);
window.addEventListener("message",function(e){
if(e.origin!==location.origin||!e.data||!e.data.sf){return}
if(e.data.type==="select"){
var sec=e.data.section?document.querySelector('[data-sf-section="'+String(e.data.section).replace(/[^a-zA-Z0-9_-]/g,"")+'"]'):null;
select(sec,false);
if(sec&&e.data.scroll){sec.scrollIntoView({behavior:"smooth",block:"start"})}
}
});
var key="sf-scroll:"+location.pathname;
window.addEventListener("pagehide",function(){try{sessionStorage.setItem(key,String(window.scrollY))}catch(err){}});
function restore(){
try{var y=Number(sessionStorage.getItem(key)||0);if(y>0&&!location.hash){window.scrollTo({top:y,behavior:"instant"})}}catch(err){}
send({type:"ready",path:location.pathname});
}
if(document.readyState==="complete"){restore()}else{window.addEventListener("load",restore)}
})();
`;
