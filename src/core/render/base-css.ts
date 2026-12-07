/** Base stylesheet shared by every generated site. Section styles are added per section. */

export const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:5.5rem}
body{margin:0;font-family:var(--font-body);font-size:1.0625rem;line-height:1.65;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;overflow-x:hidden}
body,.tone-default,.tone-soft,.tone-brand,.tone-invert{background:var(--bg);color:var(--text)}
img,svg,video{display:block;max-width:100%}
img{height:auto}
h1,h2,h3,h4{font-family:var(--font-head);font-weight:var(--head-weight);letter-spacing:var(--head-tracking);text-transform:var(--head-transform);line-height:1.08;margin:0;text-wrap:balance}
p,ul,ol,dl,dd,figure,blockquote{margin:0}
p{text-wrap:pretty}
ul,ol{padding:0;list-style:none}
a{color:var(--link);text-decoration-thickness:.08em;text-underline-offset:.2em}
a:hover{text-decoration-thickness:.14em}
button,input,textarea,select{font:inherit;color:inherit}
:focus-visible{outline:3px solid var(--link);outline-offset:3px;border-radius:4px}
::selection{background:var(--brand);color:var(--on-brand)}
[hidden]{display:none!important}

/* Working colours. Tones re-map them for a whole section. */
:root,.tone-default{--bg:var(--c-bg);--card:var(--c-card);--text:var(--c-text);--muted:var(--c-muted);--border:var(--c-border);--link:var(--c-link);--tint:var(--c-tint);--brand:var(--c-brand);--on-brand:var(--c-on-brand);--btn-bg:var(--c-brand);--btn-fg:var(--c-on-brand)}
.tone-soft{--bg:var(--c-soft);--card:var(--c-card);--text:var(--c-text);--muted:var(--c-muted);--border:var(--c-border);--link:var(--c-link);--tint:var(--c-tint);--btn-bg:var(--c-brand);--btn-fg:var(--c-on-brand)}
.tone-invert{--bg:var(--c-ink);--card:var(--c-ink-card);--text:var(--c-on-ink);--muted:var(--c-ink-muted);--border:var(--c-ink-border);--link:var(--c-ink-link);--tint:var(--c-ink-card);--btn-bg:var(--c-brand);--btn-fg:var(--c-on-brand)}
.tone-brand{--bg:var(--c-brand);--card:var(--c-brand-card);--text:var(--c-on-brand);--muted:var(--c-brand-muted);--border:var(--c-brand-border);--link:var(--c-on-brand);--tint:var(--c-brand-card);--btn-bg:var(--c-on-brand);--btn-fg:var(--c-brand-btn-fg)}

.skip{position:absolute;left:1rem;top:-4rem;z-index:100;background:var(--c-brand);color:var(--c-on-brand);padding:.6rem 1rem;border-radius:var(--radius-sm);text-decoration:none;font-weight:600}
.skip:focus{top:1rem}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}

.container{width:min(100% - 2.5rem, 72.5rem);margin-inline:auto}
.container-narrow{width:min(100% - 2.5rem, 46rem);margin-inline:auto}
.section{padding-block:var(--section-y);position:relative}
.section + .section.tone-default:not(.s-hero){border-top:0}

.h1{font-size:clamp(2.5rem,6.2vw,4.6rem)}
.h2{font-size:clamp(1.9rem,4vw,3rem)}
.h3{font-size:clamp(1.2rem,2vw,1.4rem);line-height:1.25;letter-spacing:-.015em}
.lead{font-size:clamp(1.1rem,1.6vw,1.3rem);line-height:1.6;color:var(--muted)}
.muted{color:var(--muted)}
.eyebrow{display:inline-flex;align-items:center;gap:.5rem;font-size:.8125rem;font-weight:650;letter-spacing:.09em;text-transform:uppercase;color:var(--link);margin-bottom:1.1rem}
.prose > * + *{margin-top:1.1em}
.prose{color:var(--muted)}

.head{max-width:44rem;margin-bottom:clamp(2.25rem,5vw,3.75rem)}
.head .lead{margin-top:1.1rem}
.head--center{margin-inline:auto;text-align:center}
.head--center .btn-row{justify-content:center}

.btn{display:inline-flex;align-items:center;justify-content:center;gap:.55rem;min-height:3rem;padding:.7rem 1.45rem;border-radius:var(--radius-btn);border:var(--border-w) solid transparent;font-weight:620;font-size:1rem;line-height:1.2;text-decoration:none;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease,background-color .18s ease,border-color .18s ease}
.btn .icon{width:1.1em;height:1.1em;transition:transform .18s ease}
.btn:hover .icon{transform:translateX(3px)}
.btn-primary{background:var(--btn-bg);color:var(--btn-fg);box-shadow:0 1px 2px rgb(0 0 0 / .12),0 8px 24px -10px color-mix(in srgb,var(--btn-bg) 70%,transparent)}
.btn-primary:hover{transform:translateY(-2px);box-shadow:0 2px 4px rgb(0 0 0 / .14),0 14px 30px -10px color-mix(in srgb,var(--btn-bg) 80%,transparent)}
.btn-ghost{background:transparent;color:var(--text);border-color:var(--border)}
.btn-ghost:hover{border-color:var(--text);transform:translateY(-2px)}
.btn-row{display:flex;flex-wrap:wrap;gap:.8rem;margin-top:2rem}
.link-arrow{display:inline-flex;align-items:center;gap:.4rem;font-weight:620;text-decoration:none}
.link-arrow .icon{width:1em;height:1em;transition:transform .18s ease}
.link-arrow:hover .icon{transform:translateX(4px)}

.icon{width:1.5rem;height:1.5rem;flex:none}
.icon-box{display:inline-grid;place-items:center;width:3rem;height:3rem;border-radius:var(--radius);background:var(--tint);color:var(--link);margin-bottom:1.2rem}
.tone-brand .icon-box{color:var(--text)}

.card{background:var(--card);border:var(--border-w) solid var(--border);border-radius:var(--radius-lg);padding:clamp(1.4rem,2.5vw,2rem)}
.grid{display:grid;gap:clamp(1rem,2.2vw,1.75rem)}
.cols-2{grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr))}
.cols-3{grid-template-columns:repeat(auto-fit,minmax(min(100%,17.5rem),1fr))}
.cols-4{grid-template-columns:repeat(auto-fit,minmax(min(100%,13.5rem),1fr))}

.media{position:relative;overflow:hidden;border-radius:var(--radius-lg);background:var(--tint)}
.media img{width:100%;height:100%;object-fit:cover}
.ar-1x1{aspect-ratio:1}.ar-4x3{aspect-ratio:4/3}.ar-3x2{aspect-ratio:3/2}.ar-16x9{aspect-ratio:16/9}.ar-3x4{aspect-ratio:3/4}.ar-4x5{aspect-ratio:4/5}.ar-21x9{aspect-ratio:21/9}

/* Reveal on scroll: only active when the script has run and motion is welcome. */
@media (prefers-reduced-motion:no-preference){
.js .reveal{opacity:0;transform:translateY(18px);transition:opacity .7s cubic-bezier(.2,.7,.2,1),transform .7s cubic-bezier(.2,.7,.2,1)}
.js .reveal.is-in{opacity:1;transform:none}
.js .reveal-d1{transition-delay:.08s}.js .reveal-d2{transition-delay:.16s}.js .reveal-d3{transition-delay:.24s}.js .reveal-d4{transition-delay:.32s}.js .reveal-d5{transition-delay:.4s}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}

/* Header */
.site-header{position:sticky;top:0;z-index:50;background:color-mix(in srgb,var(--c-bg) 86%,transparent);backdrop-filter:saturate(1.6) blur(14px);-webkit-backdrop-filter:saturate(1.6) blur(14px);border-bottom:1px solid transparent;transition:border-color .2s ease,box-shadow .2s ease}
.site-header.is-stuck{border-bottom-color:var(--c-border)}
.site-header__in{display:flex;align-items:center;justify-content:space-between;gap:1.5rem;min-height:4.5rem}
.brand{white-space:nowrap;display:inline-flex;align-items:center;gap:.6rem;font-family:var(--font-head);font-weight:750;font-size:1.2rem;letter-spacing:-.02em;color:var(--c-text);text-decoration:none}
.brand__mark{display:grid;place-items:center;width:2.1rem;height:2.1rem;border-radius:calc(var(--radius-sm) + 2px);background:var(--c-brand);color:var(--c-on-brand);font-size:1rem;font-weight:800;letter-spacing:0}
.nav{display:flex;align-items:center;gap:.35rem}
.nav a{color:var(--c-muted);text-decoration:none;font-weight:550;font-size:.97rem;padding:.5rem .8rem;border-radius:var(--radius-sm);transition:color .15s ease,background-color .15s ease}
.nav a:hover,.nav a[aria-current="page"]{color:var(--c-text)}
.nav a[aria-current="page"]{background:var(--c-soft)}
.site-header__actions{display:flex;align-items:center;gap:.75rem}
.site-header .btn{min-height:2.6rem;padding:.5rem 1.1rem;font-size:.95rem}
.nav-toggle{display:none;width:2.75rem;height:2.75rem;align-items:center;justify-content:center;background:transparent;border:1px solid var(--c-border);border-radius:var(--radius-sm);cursor:pointer;color:var(--c-text)}
.nav-toggle .icon-close{display:none}
.site-header--centered .site-header__in{display:grid;grid-template-columns:1fr auto 1fr}
.site-header--centered .site-header__actions{justify-content:flex-end}
@media (max-width:56rem){
.nav-toggle{display:inline-flex}
.site-header--centered .site-header__in{display:flex}
.nav{position:absolute;left:0;right:0;top:100%;flex-direction:column;align-items:stretch;gap:.15rem;padding:1rem 1.25rem 1.5rem;background:var(--c-bg);border-bottom:1px solid var(--c-border);box-shadow:0 24px 40px -24px rgb(0 0 0 / .35);display:none}
.nav a{padding:.85rem .9rem;font-size:1.05rem}
.nav-open .nav{display:flex}
.nav-open .nav-toggle .icon-open{display:none}
.nav-open .nav-toggle .icon-close{display:block}
.site-header__actions .btn{display:none}
}

/* Footer */
.site-footer{padding-block:clamp(3rem,6vw,4.5rem) 2rem;border-top:1px solid var(--border)}
.site-footer a{color:var(--muted);text-decoration:none}
.site-footer a:hover{color:var(--text);text-decoration:underline}
.site-footer__grid{display:grid;gap:2.5rem;grid-template-columns:minmax(0,1.6fr) repeat(auto-fit,minmax(9rem,1fr))}
.site-footer__about{max-width:22rem;color:var(--muted)}
.site-footer__about .brand{color:var(--text);margin-bottom:1rem}
.site-footer h2{font-family:var(--font-body);font-size:.8125rem;font-weight:650;letter-spacing:.09em;text-transform:uppercase;color:var(--text);margin-bottom:1rem}
.site-footer li + li{margin-top:.55rem}
.site-footer__bottom{display:flex;flex-wrap:wrap;gap:.75rem 2rem;justify-content:space-between;margin-top:3rem;padding-top:1.5rem;border-top:1px solid var(--border);color:var(--muted);font-size:.9rem}
.site-footer--simple .site-footer__row{display:flex;flex-wrap:wrap;gap:1.25rem 2rem;align-items:center;justify-content:space-between}
.site-footer--simple .site-footer__links{display:flex;flex-wrap:wrap;gap:.5rem 1.5rem}
.site-footer--simple li + li{margin-top:0}
@media (max-width:48rem){.site-footer__grid{grid-template-columns:1fr 1fr}.site-footer__about{grid-column:1/-1}}

/* Style families */
.style-elegant .eyebrow,.style-editorial .eyebrow{letter-spacing:.22em;font-weight:500}
.style-elegant .btn,.style-editorial .btn{letter-spacing:.04em;font-weight:550}
.style-elegant .h1,.style-editorial .h1{font-size:clamp(2.7rem,6.8vw,5.2rem);line-height:1.02}
.style-editorial .section + .section{border-top:1px solid var(--border)}
.style-editorial .card,.style-elegant .card{background:transparent}
.style-bold .h1{font-size:clamp(2.8rem,7.4vw,5.6rem);line-height:.98}
.style-bold .h2{font-size:clamp(2.1rem,4.8vw,3.6rem)}
.style-playful .card{box-shadow:6px 6px 0 var(--border)}
.style-playful .btn-primary{box-shadow:4px 4px 0 color-mix(in srgb,var(--btn-bg) 45%,var(--text))}
.style-playful .btn-primary:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 color-mix(in srgb,var(--btn-bg) 45%,var(--text))}
.style-playful .icon-box{border-radius:999px}
.style-brutalist .card,.style-brutalist .media,.style-brutalist .btn{border:2px solid var(--text)}
.style-brutalist .card,.style-brutalist .btn-primary{box-shadow:6px 6px 0 var(--text)}
.style-brutalist .btn-primary:hover{transform:translate(-2px,-2px);box-shadow:8px 8px 0 var(--text)}
.style-brutalist .eyebrow,.style-tech .eyebrow{font-family:var(--font-mono);letter-spacing:.06em;font-weight:500}
.style-brutalist .site-header{border-bottom:2px solid var(--c-text);backdrop-filter:none;background:var(--c-bg)}
.style-tech .card{background:linear-gradient(180deg,color-mix(in srgb,var(--card) 100%,transparent),color-mix(in srgb,var(--card) 55%,transparent));box-shadow:inset 0 1px 0 rgb(255 255 255 / .06)}
.style-tech .card:hover{border-color:color-mix(in srgb,var(--brand) 60%,var(--border))}
.style-tech .btn-primary{box-shadow:0 0 0 1px color-mix(in srgb,var(--btn-bg) 60%,white),0 10px 40px -8px var(--btn-bg)}
.style-tech .eyebrow::before{content:"";width:.45rem;height:.45rem;border-radius:50%;background:var(--brand);box-shadow:0 0 12px 2px var(--brand)}
.style-corporate .card{box-shadow:0 1px 2px rgb(0 0 0 / .05),0 12px 32px -20px rgb(0 0 0 / .25)}
.style-minimal .card{box-shadow:0 1px 2px rgb(0 0 0 / .04)}
.card{transition:border-color .2s ease,transform .2s ease,box-shadow .2s ease}
`;
