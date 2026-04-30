/* ════════════════════════════════════════
   DanielVFSite — main.js  (versión 2)
   ════════════════════════════════════════ */

let allProducts = [];
let allBrands   = [];
let siteConfig  = {};

document.addEventListener('DOMContentLoaded', () => {
  initPreloader();
  loadData();
  initNavbar();
  initHamburger();
  initHeroSlider();
  initSplit();
  initModal();
  handleNavCatLinks();
  initScrollReveal();
  document.getElementById('yr').textContent = new Date().getFullYear();
});

// ── Carga de datos ────────────────────────
function loadData() {
  const sp = localStorage.getItem('dvf_products');
  allProducts = sp ? JSON.parse(sp) : (typeof SEED_PRODUCTS !== 'undefined' ? SEED_PRODUCTS : []);
  if (!sp && allProducts.length) localStorage.setItem('dvf_products', JSON.stringify(allProducts));

  const sb = localStorage.getItem('dvf_brands');
  allBrands = sb ? JSON.parse(sb) : (typeof SEED_BRANDS !== 'undefined' ? SEED_BRANDS : []);

  // Migración: si las marcas guardadas no tienen los campos nuevos, actualizarlos desde SEED_BRANDS
  if (sb && typeof SEED_BRANDS !== 'undefined') {
    let migrated = false;
    allBrands = allBrands.map(b => {
      if (!('imagen' in b) || !('heroImagen' in b) || !('descripcion' in b)) {
        const seed = SEED_BRANDS.find(s => s.nombre === b.nombre);
        migrated = true;
        return { imagen:'', heroImagen:'', descripcion:'', ...b, ...(seed ? { descripcion: seed.descripcion } : {}) };
      }
      return b;
    });
    if (migrated) localStorage.setItem('dvf_brands', JSON.stringify(allBrands));
  }
  if (!sb && allBrands.length) localStorage.setItem('dvf_brands', JSON.stringify(allBrands));

  const sc = localStorage.getItem('dvf_config');
  siteConfig = sc ? JSON.parse(sc) : (typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG : {});

  // Migración config: agregar campos nuevos
  if (sc && typeof SITE_CONFIG !== 'undefined') {
    let cfgMigrated = false;
    ['catRelojesImg','catPerfumesImg','catRelojesTexto','catPerfumesTexto','heroSlides'].forEach(k => {
      if (!(k in siteConfig)) { siteConfig[k] = SITE_CONFIG[k] || (k==='heroSlides'?[]:'' ); cfgMigrated = true; }
    });
    if (cfgMigrated) localStorage.setItem('dvf_config', JSON.stringify(siteConfig));
  }
  if (!sc && siteConfig.nombre) localStorage.setItem('dvf_config', JSON.stringify(siteConfig));

  applyConfig();
  buildMarquee();
  applySplitImages();
  updateStats();
}


// ── Config ────────────────────────────────
function applyConfig() {
  const c = siteConfig;
  if (!c) return;
  const wa = `https://wa.me/${(c.whatsapp||'').replace(/\D/g,'')}`;
  const set = (id, val) => { const el=document.getElementById(id); if(el) el.textContent=val; };
  const setHref = (id, val) => { const el=document.getElementById(id); if(el) el.href=val; };
  set('ctWa', c.whatsapp ? `+${c.whatsapp}` : '');
  set('ctEmail', c.email||'');
  set('ctDir', c.direccion||'');
  set('footerSlogan', c.slogan||'');
  setHref('waFloat', wa);
  ['linkIG','ftIG'].forEach(id => { const el=document.getElementById(id); if(el&&c.instagram) el.href=c.instagram; });
  ['linkFB','ftFB'].forEach(id => { const el=document.getElementById(id); if(el&&c.facebook)  el.href=c.facebook; });
  ['linkWA2','ftWA'].forEach(id => { const el=document.getElementById(id); if(el) el.href=wa; });
  const mwa = document.getElementById('modalWA'); if(mwa) mwa.href=wa;

  // Split texts
  if (c.catRelojesTexto) { const el=document.getElementById('splitRelojesTitle'); if(el) el.textContent=c.catRelojesTexto; }
  if (c.catPerfumesTexto){ const el=document.getElementById('splitPerfumesTitle'); if(el) el.textContent=c.catPerfumesTexto; }
}

function applySplitImages() {
  const c = siteConfig;
  const rBg = document.getElementById('splitRelojesBg');
  const pBg = document.getElementById('splitPerfumesBg');
  if (rBg && c.catRelojesImg) rBg.style.backgroundImage = `url('${c.catRelojesImg}')`;
  if (pBg && c.catPerfumesImg) pBg.style.backgroundImage = `url('${c.catPerfumesImg}')`;
}

// ── Marquee ───────────────────────────────
function buildMarquee() {
  const track = document.getElementById('marqueeTrack');
  if (!track) return;
  const names = allBrands.map(b => b.nombre);
  const doubled = [...names, ...names];
  track.innerHTML = doubled.map(n =>
    `<div class="brand-item"><span class="brand-name">${n}</span><span class="brand-sep">·</span></div>`
  ).join('');
}

// ── Split diagonal ────────────────────────
function initSplit() {
  const section   = document.getElementById('splitSection');
  const leftPanel = document.getElementById('splitRelojes');
  const rightPanel= document.getElementById('splitPerfumes');

  // Click para mostrar marcas
  leftPanel?.addEventListener('click',  () => showBrands('relojes'));
  rightPanel?.addEventListener('click', () => showBrands('perfumes'));
  document.getElementById('backToSplit')?.addEventListener('click', hideBrands);

  // Touch para activar el efecto visual en móvil (simula el hover)
  if (section && ('ontouchstart' in window || navigator.maxTouchPoints > 0)) {
    leftPanel?.addEventListener('touchstart', () => {
      section.classList.add('tl');
      section.classList.remove('tr');
      if (navigator.vibrate) navigator.vibrate(8); // vibración háptica leve
    }, { passive: true });

    rightPanel?.addEventListener('touchstart', () => {
      section.classList.add('tr');
      section.classList.remove('tl');
      if (navigator.vibrate) navigator.vibrate(8);
    }, { passive: true });

    // Al soltar el toque, mantener el estado hasta que el usuario toque otro panel
    // (el clic luego abre las marcas)
  }
}


function showBrands(cat) {
  const sec  = document.getElementById('brandSection');
  const grid = document.getElementById('brandGrid');
  const lbl  = document.getElementById('brandSectionLabel');
  const ttl  = document.getElementById('brandSectionTitle');
  if (!sec || !grid) return;

  const catBrands = allBrands.filter(b => b.categoria === cat || b.categoria === 'ambas');
  // If a brand has products in this cat even if not explicitly listed
  const brandsWithProds = [...new Set(allProducts.filter(p => p.categoria === cat).map(p => p.marca))];
  const display = catBrands.length ? catBrands : brandsWithProds.map(n => ({ id:n, nombre:n, categoria:cat }));

  lbl.textContent = cat === 'relojes' ? 'Colección de Relojes' : 'Colección de Perfumes';
  ttl.textContent = cat === 'relojes' ? 'Marcas de Relojes' : 'Marcas de Perfumes';

  const catLabel = cat === 'relojes' ? '⌚ Relojes' : '💧 Perfumes';

  grid.innerHTML = display.map(b => {
    const bg = b.imagen
      ? `background-image:url('${b.imagen}')`
      : `background-color:#1a1a1a`;
    return `
      <div class="brand-card" onclick="goToBrand('${encodeURIComponent(b.nombre)}','${cat}')">
        <div class="brand-card-bg" style="${bg}"></div>
        <div class="brand-card-overlay"></div>
        <div class="brand-card-body">
          <div class="brand-card-cat">${catLabel}</div>
          <div class="brand-card-name">${b.nombre}</div>
          <div class="brand-card-cta">Ver colección <i class="fas fa-arrow-right"></i></div>
        </div>
      </div>`;
  }).join('');

  sec.classList.add('visible');
  setTimeout(() => sec.scrollIntoView({ behavior:'smooth', block:'start' }), 80);
}

function hideBrands() {
  const sec = document.getElementById('brandSection');
  if (sec) sec.classList.remove('visible');
  document.getElementById('splitSection')?.scrollIntoView({ behavior:'smooth', block:'start' });
}

function goToBrand(brand, cat) {
  window.location.href = `brand.html?brand=${brand}&cat=${cat}`;
}

// ── Nav links hacia catálogo ──────────────
function handleNavCatLinks() {
  document.querySelectorAll('[data-cat]').forEach(link => {
    link.addEventListener('click', () => {
      const cat = link.dataset.cat;
      if (cat) setTimeout(() => showBrands(cat), 350);
    });
  });
}

// ── Hero Slider ───────────────────────────
function buildHeroSlides() {
  const wrapper = document.getElementById('heroWrapper');
  if (!wrapper) return;
  const slides = (siteConfig.heroSlides && siteConfig.heroSlides.length)
    ? siteConfig.heroSlides
    : (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG.heroSlides ? SITE_CONFIG.heroSlides : []);

  if (!slides.length) return;

  wrapper.innerHTML = slides.map(s => {
    // Fondo: imagen o video
    let bgHtml = '';
    if (s.tipo === 'video' && s.src) {
      bgHtml = `<video class="hero-video" autoplay muted loop playsinline>
        <source src="${s.src}" type="video/mp4">
      </video>`;
    } else {
      const imgSrc = s.src || '';
      const bgStyle = imgSrc
        ? `background-image:url('${imgSrc}');background-color:#0f0f0f`
        : `background:linear-gradient(135deg,#0c0c0c 0%,#1a1510 100%)`;
      bgHtml = `<div class="hero-bg" style="${bgStyle}"></div>`;
    }

    // Botón
    const btnHtml = s.btnTexto
      ? `<div class="hero-btns">
           <a href="#catalogo" class="btn${s.btnCat ? '' : ' btn-solid'}" ${s.btnCat ? `data-cat="${s.btnCat}"` : ''}>
             <span>${s.btnTexto}</span> <i class="fas fa-arrow-right"></i>
           </a>
         </div>`
      : '';

    return `
      <div class="swiper-slide hero-slide">
        ${bgHtml}
        <div class="hero-overlay"></div>
        <div class="hero-content">
          ${s.etiqueta ? `<div class="hero-label">${s.etiqueta}</div>` : ''}
          <h1 class="hero-title">${s.titulo || ''}</h1>
          ${s.descripcion ? `<p class="hero-desc">${s.descripcion}</p>` : ''}
          ${btnHtml}
        </div>
      </div>`;
  }).join('');
}

function initHeroSlider() {
  buildHeroSlides(); // Construir slides primero
  const swiper = new Swiper('.swiper-hero', {
    loop: true,
    autoplay: { delay: 7000, disableOnInteraction: false },
    speed: 1200,
    effect: 'fade',
    pagination: { el: '.swiper-pagination', clickable: true },
    on: {
      // Pausa videos al cambiar slide
      slideChangeTransitionStart() {
        document.querySelectorAll('.hero-video').forEach(v => { try { v.pause(); } catch(e){} });
      },
      // Reanuda video en el slide activo
      slideChangeTransitionEnd() {
        const activeSlide = this.slides[this.activeIndex];
        const vid = activeSlide?.querySelector('.hero-video');
        if (vid) vid.play().catch(() => {});
      }
    }
  });
  // Enlazar data-cat de botones en slides dinámicos
  document.querySelectorAll('.swiper-hero [data-cat]').forEach(link => {
    link.addEventListener('click', () => {
      const cat = link.dataset.cat;
      if (cat) setTimeout(() => showBrands(cat), 350);
    });
  });
}

// ── Navbar scroll ─────────────────────────
function initNavbar() {
  const nav = document.getElementById('navbar');
  window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 60));
}

// ── Hamburger ─────────────────────────────
function initHamburger() {
  const btn = document.getElementById('hamburger');
  const menu = document.getElementById('mobileMenu');
  btn?.addEventListener('click', () => {
    btn.classList.toggle('active');
    menu.classList.toggle('open');
    document.body.style.overflow = menu.classList.contains('open') ? 'hidden' : '';
  });
  menu?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    btn.classList.remove('active'); menu.classList.remove('open'); document.body.style.overflow='';
  }));
}

// ── Modal ─────────────────────────────────
function initModal() {
  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  document.getElementById('productModal')?.addEventListener('click', e => { if(e.target.id==='productModal') closeModal(); });
  document.addEventListener('keydown', e => { if(e.key==='Escape') closeModal(); });
}
function openModal(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;
  document.getElementById('modalImg').src = p.imagen;
  document.getElementById('modalImg').onerror = function(){ this.src=`https://placehold.co/500x500/131313/c8a96e?text=${encodeURIComponent(p.nombre)}`; };
  document.getElementById('modalBrand').textContent = p.marca;
  document.getElementById('modalName').textContent  = p.nombre;
  document.getElementById('modalSub').textContent   = p.subcategoria||'';
  document.getElementById('modalDesc').textContent  = p.descripcion||'';
  document.getElementById('modalPrice').textContent = p.precio||'';
  const wa  = (siteConfig.whatsapp||'').replace(/\D/g,'');
  const msg = encodeURIComponent(`Hola, me interesa: ${p.nombre} (${p.marca}) — Precio: ${p.precio}`);
  const mwa = document.getElementById('modalWA');
  if (mwa) mwa.href = wa ? `https://wa.me/${wa}?text=${msg}` : '#';
  document.getElementById('productModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  document.getElementById('productModal')?.classList.remove('open');
  document.body.style.overflow = '';
}

// ── Scroll reveal ─────────────────────────
function initScrollReveal() {
  const run = () => {
    const items = document.querySelectorAll('.scroll-reveal:not(.revealed)');
    if (!items.length) return;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => { if(e.isIntersecting){ e.target.classList.add('revealed'); io.unobserve(e.target); } });
      }, {threshold:0.07, rootMargin:'0px 0px -30px 0px'});
      items.forEach(el => io.observe(el));
    } else {
      items.forEach(el => el.classList.add('revealed'));
    }
    setTimeout(() => document.querySelectorAll('.scroll-reveal:not(.revealed)').forEach(el=>el.classList.add('revealed')), 1200);
  };
  run();
}

// ── Preloader ─────────────────────────────
function initPreloader() {
  const hide = () => {
    const pre = document.getElementById('preloader');
    if (pre) { pre.style.opacity='0'; pre.style.transition='opacity .6s'; setTimeout(()=>{ if(pre.parentNode) pre.remove(); },700); }
  };
  if (document.readyState==='complete') setTimeout(hide,1500);
  else { window.addEventListener('load',()=>setTimeout(hide,1200)); setTimeout(hide,2500); }
}

// ── Estadísticas ──────────────────────────
function updateStats() {
  const bc = new Set(allProducts.map(p=>p.marca)).size;
  setTimeout(()=>{ animateCount('statProds',allProducts.length); animateCount('statBrands',bc); },300);
}
function animateCount(id,target) {
  const el=document.getElementById(id); if(!el) return;
  let n=0; const step=Math.ceil(target/40);
  const t=setInterval(()=>{ n=Math.min(n+step,target); el.textContent=n; if(n>=target) clearInterval(t); },40);
}

// ── Formulario de contacto ────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('contactForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const msg = document.getElementById('formMsg');
    msg.className='form-msg success';
    msg.textContent='✓ Mensaje enviado. ¡Nos pondremos en contacto pronto!';
    e.target.reset();
    setTimeout(()=>{ msg.className='form-msg'; },5000);
  });
});
