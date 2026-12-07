/** The small script every generated site ships. Plain ES5-style, no dependencies. */

export const SITE_JS = `(function(){
"use strict";
var d=document,r=d.documentElement;
r.classList.add("js");
function ready(f){if(d.readyState!=="loading"){f()}else{d.addEventListener("DOMContentLoaded",f)}}
ready(function(){
var h=d.querySelector(".site-header"),t=d.querySelector(".nav-toggle");
function closeNav(){if(h){h.classList.remove("nav-open")}if(t){t.setAttribute("aria-expanded","false")}}
if(h&&t){
t.addEventListener("click",function(){var open=h.classList.toggle("nav-open");t.setAttribute("aria-expanded",open?"true":"false")});
Array.prototype.forEach.call(h.querySelectorAll(".nav a"),function(a){a.addEventListener("click",closeNav)});
d.addEventListener("keydown",function(e){if(e.key==="Escape"){closeNav()}});
}
if(h){var onScroll=function(){h.classList.toggle("is-stuck",window.scrollY>8)};onScroll();window.addEventListener("scroll",onScroll,{passive:true})}
var els=d.querySelectorAll(".reveal");
if("IntersectionObserver" in window){
var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add("is-in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -6% 0px",threshold:0.06});
Array.prototype.forEach.call(els,function(el){io.observe(el)});
}else{Array.prototype.forEach.call(els,function(el){el.classList.add("is-in")})}
Array.prototype.forEach.call(d.querySelectorAll("form[data-sf-form]"),function(form){
form.addEventListener("submit",function(e){
e.preventDefault();
var status=form.querySelector(".ct__status"),btn=form.querySelector("button[type=submit]");
var data={};Array.prototype.forEach.call(form.elements,function(el){if(el.name){data[el.name]=el.value}});
if(btn){btn.disabled=true}
if(status){status.textContent="Sending..."}
fetch(form.action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})
.then(function(res){return res.json().catch(function(){return {}}).then(function(body){return {ok:res.ok,body:body}})})
.then(function(out){
if(out.ok){form.reset();if(status){status.textContent="Thank you! Your message has been sent."}}
else{if(status){status.textContent=(out.body&&out.body.error)||"Sorry, something went wrong. Please try again."}}
})
.catch(function(){if(status){status.textContent="Sorry, we could not send your message. Please check your connection and try again."}})
.then(function(){if(btn){btn.disabled=false}});
});
});
});
})();
`;
