/* DocSynapse paywall — contextual "subscribe" pop-up for non-Premium users.
   Load in <head> on every page that links to (or is) a module:  <script src="paywall.js?v=1"></script>
   - tapping a link to a module page opens the pop-up for that module instead of navigating
   - landing directly on a module page (notification, deep link) shows the pop-up; "Maybe later" → home
   - Paywall.open()        → generic Premium offer (e.g. profile → Subscription)
   - Paywall.open('cme')   → offer framed around one module
   Premium = an active subscription from subscription.html (docSub) or docPlan === 'premium'. */
(function(){
  // temporary single offer — same pricing as the "3m" plan in subscription.html
  const OFFER = { plan:'3m', months:3, mrp:7497, price:5397 };

  const ic = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';
  const MODULES = {
    cme:     { name:'CME', tagline:'Conferences, credits & live sessions', href:'cme.html',
               icon:ic('<circle cx="12" cy="8" r="6"/><path d="m9 13.5-1.5 7 4.5-2.5 4.5 2.5-1.5-7"/><path d="m9.5 8 1.7 1.7L15 6.5"/>'),
               points:['Join live CMEs, webinars & conferences','Earn and track your CME credits','Download verified certificates'] },
    doxy:    { name:'Doxy AI', tagline:'Your clinical AI assistant', href:'doxy.html',
               icon:ic('<rect x="4" y="8" width="15" height="12" rx="5"/><path d="M11.5 8V4.5"/><circle cx="11.5" cy="3.2" r="1" fill="currentColor" stroke="none"/><circle cx="9" cy="13.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="14" cy="13.5" r="1.2" fill="currentColor" stroke="none"/><path d="M9 17c1 1.1 4 1.1 5 0"/>'),
               points:['Ask clinical questions anytime','Quick summaries of guidelines & research','Draft notes and referral letters faster'] },
    referral:{ name:'Referrals', tagline:'Send & track patient referrals', href:'referral.html',
               icon:ic('<circle cx="8" cy="8" r="3.2"/><path d="M3 19v-1a5 5 0 0 1 5-5h1"/><path d="M14 14h7"/><path d="m18 10.5 3.5 3.5-3.5 3.5"/>'),
               points:['Unlimited referrals to any specialist','Track every referral in real time','Share patient documents securely'] },
    network: { name:'Network & Posts', tagline:'Connect with verified doctors', href:'network.html',
               icon:ic('<path d="M17 20v-1.5a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4V20"/><circle cx="8" cy="7" r="3.2"/><path d="M20 20v-1.5a4 4 0 0 0-2.6-3.75"/><path d="M15 4.2a3.2 3.2 0 0 1 0 6.1"/>'),
               points:['Unlimited connections','Post updates, cases & media','See full profiles of every doctor'] },
    cases:   { name:'Case discussions', tagline:'Discuss cases with peers', href:'case-discussions.html',
               icon:ic('<path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>'),
               points:['Post de-identified cases','Get opinions from specialists','Follow discussions that matter to you'] },
    medicolegal:{ name:'Medico Legal', tagline:'Support & documentation', href:'medicolegal.html',
               icon:ic('<path d="M12 4v16"/><path d="M7 20h10"/><path d="M5 8h14"/><path d="M5 8l-2.5 5.5a2.6 2.6 0 0 0 5 0Z"/><path d="M19 8l-2.5 5.5a2.6 2.6 0 0 0 5 0Z"/>'),
               points:['Expert medico-legal guidance','Consent & documentation templates','Raise case-specific support requests'] },
    presentations:{ name:'Presentations', tagline:'Build & share clinical decks', href:'presentations.html',
               icon:ic('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8"/><path d="M12 16v4"/><path d="M7 12v-3"/><path d="M11 12V6"/><path d="M15 12V9"/>'),
               points:['Create decks from ready templates','Share with colleagues & groups','Present at CMEs and conferences'] },
    myspace: { name:'My Space', tagline:'Discover & share resources', href:'files.html',
               icon:ic('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>'),
               points:['Store and organise clinical resources','Share files with your network','Access shared libraries'] },
  };
  const ORDER = ['cme','doxy','referral','network','cases','medicolegal','presentations','myspace'];

  // page → module. Pages not listed (home, profile, settings, notifications, subscription…) stay free.
  const ROUTES = [
    [/^(cme|cme-[a-z-]+|create-cme|speakers|live-events|live-player)\.html$/, 'cme'],
    [/^doxy\.html$/, 'doxy'],
    [/^(referral|create-referral)\.html$/, 'referral'],
    [/^(network|network-search|connections|post)\.html$/, 'network'],
    [/^(case-discussions|post-case)\.html$/, 'cases'],
    [/^medicolegal\.html$/, 'medicolegal'],
    [/^(presentations|presentation-[a-z-]+|create-presentation)\.html$/, 'presentations'],
    [/^(files|space-item)\.html$/, 'myspace'],
  ];
  function moduleFor(href){
    if(!href || /^(https?:|mailto:|tel:|#|javascript:)/i.test(href)) return null;
    const file = href.split(/[?#]/)[0].split('/').pop();
    const r = ROUTES.find(([re])=>re.test(file));
    return r ? r[1] : null;
  }

  function isPremium(){
    try{
      const s = JSON.parse(localStorage.getItem('docSub')||'null');
      if(s && new Date(s.end) > new Date()) return true;
      return localStorage.getItem('docPlan') === 'premium';
    }catch(e){ return false; }
  }

  const inr = n => '₹'+Math.round(n).toLocaleString('en-IN');
  const X  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12 10 17 19 7"/></svg>';
  const LOCK  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const CROWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Z"/><path d="M5 19h14"/></svg>';
  const CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>';
  const INFO  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12" y2="8"/></svg>';

  const CSS = `
  .pw-bd{position:absolute;inset:0;z-index:200;background:rgba(12,16,32,.48);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:grid;place-items:center;padding:36px;opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s;}
  .pw-bd.open{opacity:1;visibility:visible;}
  .pw-modal{--pw-gold:#c9a15b;--pw-gold-l:#ecd49e;
    position:relative;width:100%;max-width:290px;max-height:100%;display:flex;flex-direction:column;background:var(--card);border-radius:22px;overflow:hidden;color:var(--ink);text-align:center;font-family:inherit;
    box-shadow:0 30px 60px -24px rgba(10,20,50,.5),0 0 0 1px rgba(255,255,255,.05);
    transform:translateY(16px) scale(.96);opacity:0;transition:transform .4s cubic-bezier(.2,.9,.3,1.15),opacity .3s;}
  .pw-bd.open .pw-modal{transform:none;opacity:1;}

  /* header — soft gradient with a gentle curve */
  .pw-top{flex:0 0 auto;position:relative;overflow:hidden;padding:20px 18px 26px;color:#fff;
    background:radial-gradient(120% 90% at 50% 0%,var(--d3) 0%,var(--d2) 55%,var(--d1) 100%);
    border-radius:0 0 50% 50% / 0 0 18px 18px;}
  .pw-top::before{content:"";position:absolute;left:50%;top:-60px;width:260px;height:180px;margin-left:-130px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.18),transparent);pointer-events:none;}
  .pw-top::after{content:"";position:absolute;left:24px;right:24px;bottom:0;height:1px;background:linear-gradient(90deg,transparent,rgba(236,212,158,.55),transparent);}
  .pw-top > *{position:relative;}
  .pw-x{position:absolute !important;top:10px;right:10px;width:26px;height:26px;border-radius:50%;border:none;background:rgba(255,255,255,.14);color:#fff;display:grid;place-items:center;cursor:pointer;z-index:2;padding:0;transition:background .15s;}
  .pw-x:hover{background:rgba(255,255,255,.26);}
  .pw-x svg{width:11px;height:11px;}
  .pw-hero{position:relative;width:52px;height:52px;margin:0 auto;border-radius:16px;display:grid;place-items:center;color:var(--brand);background:#fff;
    box-shadow:0 0 0 1px rgba(236,212,158,.7),0 0 0 5px rgba(255,255,255,.06),0 0 0 6px rgba(236,212,158,.28),0 12px 22px -10px rgba(0,0,0,.55);}
  .pw-hero svg{width:25px;height:25px;}
  .pw-hero.gold{background:linear-gradient(150deg,#fbf0d6,var(--pw-gold-l) 45%,var(--pw-gold));color:#4a3410;}
  .pw-lock{position:absolute;right:-5px;bottom:-5px;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(150deg,var(--pw-gold-l),var(--pw-gold));color:#3f2c0c;border:2.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.25);}
  .pw-lock svg{width:9px;height:9px;}
  .pw-eyebrow{display:inline-flex;align-items:center;gap:7px;margin-top:11px;font-size:8.5px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--pw-gold-l);}
  .pw-eyebrow::before,.pw-eyebrow::after{content:"";width:16px;height:1px;background:currentColor;opacity:.6;}
  .pw-top h3{font-size:19px;font-weight:800;letter-spacing:-.025em;line-height:1.15;margin:4px 0 4px;color:#fff;}
  .pw-top p{font-size:10.5px;font-weight:500;line-height:1.45;color:rgba(255,255,255,.75);margin:0 auto;max-width:200px;}

  /* body — refined price card */
  .pw-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:14px 16px 2px;}
  .pw-body::-webkit-scrollbar{width:0;}
  .pw-offer-lbl{display:inline-flex;align-items:center;gap:5px;font-size:8.5px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--pw-gold);}
  .pw-offer-lbl svg{width:11px;height:11px;}
  .pw-card{position:relative;margin-top:7px;padding:11px 12px 11px;border-radius:15px;
    background:linear-gradient(180deg,color-mix(in srgb,var(--pw-gold) 9%,var(--card)),var(--card));
    box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--pw-gold) 38%,transparent);}
  .pw-plan{display:inline-block;font-size:9.5px;font-weight:700;color:var(--slate-700);background:var(--card);border:1px solid color-mix(in srgb,var(--pw-gold) 35%,var(--line));padding:3px 10px;border-radius:20px;}
  .pw-amt{display:flex;align-items:baseline;justify-content:center;gap:8px;margin-top:7px;}
  .pw-amt s{font-size:12.5px;font-weight:600;color:var(--muted);}
  .pw-amt b{font-size:28px;font-weight:800;letter-spacing:-.04em;line-height:1;color:var(--ink);}
  .pw-tax{font-size:9.5px;font-weight:600;color:var(--muted);margin-top:5px;}
  .pw-save{display:inline-flex;align-items:center;gap:4px;margin-top:7px;font-size:9.5px;font-weight:700;color:var(--green);background:color-mix(in srgb,var(--green) 10%,transparent);padding:3px 9px;border-radius:20px;}
  .pw-save svg{width:11px;height:11px;}
  .pw-limit{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:9px;font-size:10px;font-weight:600;color:var(--muted);}
  .pw-limit svg{width:12px;height:12px;color:var(--pw-gold);}

  /* footer */
  .pw-foot{flex:0 0 auto;padding:12px 16px 12px;}
  .pw-cta{position:relative;overflow:hidden;width:100%;min-height:44px;border:none;border-radius:13px;color:#fff;font-family:inherit;font-size:13px;font-weight:700;letter-spacing:.005em;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;
    background:linear-gradient(135deg,var(--d2),var(--d3));box-shadow:0 12px 24px -14px var(--d2),inset 0 1px 0 rgba(255,255,255,.15);transition:transform .16s,box-shadow .2s;}
  .pw-cta::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.22),transparent);transform:skewX(-20deg);animation:pwShine 4.5s ease-in-out infinite 1.2s;}
  @keyframes pwShine{0%{left:-60%;}40%,100%{left:130%;}}
  .pw-cta svg{width:15px;height:15px;}
  .pw-cta .lk{display:inline-flex;color:var(--pw-gold-l);}
  .pw-cta .arr{transition:transform .16s;}
  .pw-cta:hover{box-shadow:0 16px 28px -14px var(--d2),inset 0 1px 0 rgba(255,255,255,.15);} .pw-cta:hover .arr{transform:translateX(3px);} .pw-cta:active{transform:scale(.98);}
  .pw-later{width:100%;background:none;border:none;font-family:inherit;font-size:11.5px;font-weight:600;color:var(--muted);cursor:pointer;padding:9px 0 0;}
  .pw-later:hover{color:var(--ink);}

  @media (prefers-reduced-motion:reduce){.pw-cta::after{animation:none;}}
  [data-theme="vibrant"] [data-m="cme"]{--pw-c:#d97706;}
  [data-theme="vibrant"] [data-m="doxy"]{--pw-c:#0891b2;}
  [data-theme="vibrant"] [data-m="referral"]{--pw-c:#7c3aed;}
  [data-theme="vibrant"] [data-m="network"]{--pw-c:#2563eb;}
  [data-theme="vibrant"] [data-m="cases"]{--pw-c:#0d9488;}
  [data-theme="vibrant"] [data-m="medicolegal"]{--pw-c:#e11d48;}
  [data-theme="vibrant"] [data-m="presentations"]{--pw-c:#4f46e5;}
  [data-theme="vibrant"] [data-m="myspace"]{--pw-c:#16a34a;}
  [data-theme="vibrant"] .pw-hero[data-m]{color:var(--pw-c);}
  `;

  let root=null, guardMode=false, current=null;
  function mount(){
    if(root) return;
    const st=document.createElement('style'); st.id='pw-style'; st.textContent=CSS; document.head.appendChild(st);
    root=document.createElement('div');
    root.className='pw-bd'; root.setAttribute('role','dialog'); root.setAttribute('aria-modal','true'); root.setAttribute('aria-labelledby','pwTitle');
    (document.querySelector('.phone')||document.body).appendChild(root);
    root.addEventListener('click', e=>{
      if(e.target===root || e.target.closest('[data-pw="close"]')) close();
      else if(e.target.closest('[data-pw="cta"]')) subscribe();
    });
    document.addEventListener('keydown', e=>{ if(e.key==='Escape' && root.classList.contains('open')) close(); });
  }

  const ARROW = '<svg class="arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';
  const TAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.3" fill="currentColor"/></svg>';
  function render(key){
    const m = key && MODULES[key];
    const off = OFFER, pct = Math.round((1-off.price/off.mrp)*100);
    const base = Math.round(off.price/1.18);   // price is GST-inclusive (18%)
    root.innerHTML = `
      <div class="pw-modal">
        <div class="pw-top">
          <button class="pw-x" type="button" data-pw="close" aria-label="Close">${X}</button>
          ${m ? `<div class="pw-hero" data-m="${key}">${m.icon}<span class="pw-lock">${LOCK}</span></div>`
              : `<div class="pw-hero gold">${CROWN}</div>`}
          <div class="pw-eyebrow">Premium</div>
          <h3 id="pwTitle">${m ? 'Unlock '+m.name : 'DocSynapse Premium'}</h3>
          <p>${m ? m.name+' is a Premium feature. ' : ''}Subscribe to unlock all modules</p>
        </div>
        <div class="pw-body">
          <div class="pw-offer-lbl">${CLOCK}Limited-time offer</div>
          <div class="pw-card">
            <span class="pw-plan">${off.months} months access</span>
            <div class="pw-amt"><s>${inr(off.mrp)}</s><b>${inr(off.price)}</b></div>
            <div class="pw-tax">Incl. all taxes · ${inr(base)} + ${inr(off.price-base)} GST (18%)</div>
            <span class="pw-save">${TAG}You save ${pct}%</span>
          </div>
          <div class="pw-limit">${INFO}Limited access · ${off.months} months only</div>
        </div>
        <div class="pw-foot">
          <button class="pw-cta" type="button" data-pw="cta">${m ? '<span class="lk">'+LOCK+'</span>Unlock '+m.name : '<span class="lk">'+CROWN+'</span>Subscribe now'}${ARROW}</button>
          <button class="pw-later" type="button" data-pw="close">Maybe later</button>
        </div>
      </div>`;
  }

  // next = where to go after a successful payment
  function open(key, opts){
    opts = opts || {};
    mount();
    current = { key: key||null, next: opts.next || (key && MODULES[key] ? MODULES[key].href : '') };
    guardMode = !!opts.guard;
    render(current.key);
    requestAnimationFrame(()=>root.classList.add('open'));
  }
  function close(){
    if(!root) return;
    root.classList.remove('open');
    if(guardMode) setTimeout(()=>location.replace('home.html'), 200);
  }
  function subscribe(){
    const q = new URLSearchParams({ plan: OFFER.plan });
    if(current && current.next && /^[a-z0-9-]+\.html([?#].*)?$/i.test(current.next)) q.set('next', current.next);
    if(current && current.key) q.set('from', current.key);
    location.href = 'subscription.html?'+q.toString()+'#checkout';
  }

  // intercept taps on module links (capture phase so page handlers don't navigate first)
  document.addEventListener('click', e=>{
    const a = e.target.closest && e.target.closest('a[href]'); if(!a) return;
    const href = a.getAttribute('href'), key = moduleFor(href);
    if(!key || isPremium()) return;
    if(key === moduleFor(location.pathname)) return;   // in-module navigation on an already-guarded page
    e.preventDefault(); e.stopPropagation();
    open(key, { next: href });
  }, true);

  // landing directly on a module page without Premium
  function guardPage(){
    const key = moduleFor(location.pathname);
    if(key && !isPremium()) open(key, { guard:true, next: location.pathname.split('/').pop()+location.search });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', guardPage); else guardPage();

  window.Paywall = { open, close, isPremium, moduleFor, OFFER, MODULES };
})();
