/* ======== Utility helpers ======== */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const byId = id => document.getElementById(id);

const STORAGE_KEYS = {
  FAVORITES: 'tm_favorites_v1',
  USER_RECOMMENDATIONS: 'tm_user_recs_v1',
};

// Simple toast
function showToast(msg, timeout = 3000) {
  let toast = document.createElement('div');
  toast.className = 'tm-toast';
  toast.textContent = msg;
  Object.assign(toast.style, {
    position: 'fixed',
    right: '20px',
    bottom: '20px',
    background: '#9CAFAA',
    color: '#fff',
    padding: '10px 14px',
    borderRadius: '8px',
    boxShadow: '0 6px 12px rgba(0,0,0,0.15)',
    zIndex: 9999,
  });
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s';
    toast.style.opacity = 0;
    setTimeout(() => toast.remove(), 300);
  }, timeout);
}

/* ======== Sample dataset (you can edit / extend) ======== */
const DESTINATIONS = [
  // Beaches
  {
    id: 'b1',
    type: 'beach',
    title: 'Golden Sands Beach',
    country: 'India',
    short: 'Serene beach with golden sand and calm waves.',
    images: ['images/beach1.jpg', 'images/beach2.jpg'],
    details: 'Perfect for sunrise walks, local seafood stalls, and peaceful afternoons.',
    popularity: 4.8
  },
  {
    id: 'b2',
    type: 'beach',
    title: 'Clearwater Cove',
    country: 'Thailand',
    short: 'Crystal-clear water and great snorkeling.',
    images: ['images/beach2.jpg', 'images/beach1.jpg'],
    details: 'Great snorkeling & family-friendly resorts.',
    popularity: 4.6
  },

  // Temples
  {
    id: 't1',
    type: 'temple',
    title: 'Old Stone Temple',
    country: 'India',
    short: 'Ancient architecture and peaceful courtyards.',
    images: ['images/temple1.jpg', 'images/temple2.jpg'],
    details: 'Historic complex with guided tours and cultural shows.',
    popularity: 4.7
  },
  {
    id: 't2',
    type: 'temple',
    title: 'Sunrise Pagoda',
    country: 'Japan',
    short: 'A tranquil pagoda with magnificent sunrise views.',
    images: ['images/temple2.jpg', 'images/temple1.jpg'],
    details: 'Photographer favorite, seasonal festivals in spring.',
    popularity: 4.5
  },

  // Countries (featured)
  {
    id: 'c1',
    type: 'country',
    title: 'Italy Highlights',
    country: 'Italy',
    short: 'Food, art, and scenic countryside.',
    images: ['images/country1.jpg', 'images/country2.jpg'],
    details: 'From historic cities to coastal towns—ideal for a cultural tour.',
    popularity: 4.9
  },
  {
    id: 'c2',
    type: 'country',
    title: 'New Zealand Adventure',
    country: 'New Zealand',
    short: 'Mountains, lakes, and outdoor sports.',
    images: ['images/country2.jpg', 'images/country1.jpg'],
    details: 'Perfect for nature lovers and adventure seekers.',
    popularity: 4.9
  },
];

/* ======== State & storage helpers ======== */
function loadFromStorage(key, defaultValue) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch (e) {
    console.warn('Storage read failed', e);
    return defaultValue;
  }
}
function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('Storage write failed', e);
  }
}

/* ======== Rendering functions ======== */
function createCard(dest) {
  const card = document.createElement('article');
  card.className = 'tm-card';
  card.setAttribute('data-id', dest.id);
  card.setAttribute('data-type', dest.type);
  card.setAttribute('data-country', dest.country);

  // card inner HTML (accessible)
  card.innerHTML = `
    <div class="tm-card-media">
      <img data-src="${dest.images[0]}" alt="${dest.title}" class="tm-lazy" loading="lazy">
    </div>
    <div class="tm-card-body">
      <h3>${dest.title}</h3>
      <p class="tm-short">${dest.short}</p>
      <div class="tm-meta">
        <span class="tm-type">${capitalize(dest.type)}</span>
        <span class="tm-country">${dest.country}</span>
        <span class="tm-pop">★ ${dest.popularity.toFixed(1)}</span>
      </div>
      <div class="tm-card-actions">
        <button class="btn-view" aria-label="View details for ${dest.title}">View</button>
        <button class="btn-fav" aria-label="Add ${dest.title} to favorites">♡</button>
        <button class="btn-share" aria-label="Share ${dest.title}">Share</button>
      </div>
    </div>
  `;
  return card;
}

function capitalize(s) {
  return s && s[0].toUpperCase() + s.slice(1);
}

/* Renders a list of destinations into a container element */
function renderList(container, list) {
  if (!container) return;
  container.innerHTML = '';
  if (!list.length) {
    container.innerHTML = `<p class="tm-empty">No recommendations found.</p>`;
    return;
  }
  const frag = document.createDocumentFragment();
  list.forEach(d => {
    frag.appendChild(createCard(d));
  });
  container.appendChild(frag);
  attachCardEventHandlers(container);
  lazyLoadImagesIn(container);
}

/* ======== Image modal (lightbox) with mini-carousel ======== */
const ImageModal = (() => {
  let modal, overlay, titleEl, captionEl, imgEl, prevBtn, nextBtn, closeBtn;
  let currentImages = [];
  let index = 0;

  function init() {
    if (modal) return;
    modal = document.createElement('div');
    modal.className = 'tm-modal';
    modal.innerHTML = `
      <div class="tm-modal-inner" role="dialog" aria-modal="true" aria-label="Image Viewer">
        <button class="tm-modal-close" aria-label="Close viewer">&times;</button>
        <div class="tm-modal-controls">
          <button class="tm-modal-prev" aria-label="Previous image">&#10094;</button>
          <button class="tm-modal-next" aria-label="Next image">&#10095;</button>
        </div>
        <div class="tm-modal-content">
          <img class="tm-modal-img" alt="">
          <div class="tm-modal-caption"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    overlay = modal;
    titleEl = $('.tm-modal-inner', modal);
    imgEl = $('.tm-modal-img', modal);
    captionEl = $('.tm-modal-caption', modal);
    prevBtn = $('.tm-modal-prev', modal);
    nextBtn = $('.tm-modal-next', modal);
    closeBtn = $('.tm-modal-close', modal);

    // Events
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);

    document.addEventListener('keydown', (e) => {
      if (!modalOpen()) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    });
  }

  function open(images = [], start = 0, caption = '') {
    init();
    currentImages = images.slice();
    index = Math.max(0, Math.min(start || 0, currentImages.length - 1));
    render();
    modal.style.display = 'block';
    setTimeout(() => modal.classList.add('open'), 10);
    // Focus for accessibility
    $('.tm-modal-inner', modal).focus?.();
  }
  function render() {
    if (!modal) init();
    const url = currentImages[index];
    if (!url) return;
    imgEl.src = url;
    imgEl.alt = `Image ${index + 1}`;
    captionEl.textContent = `${index + 1} / ${currentImages.length} — ${captionEl.textContent || ''}`;
  }
  function prev() {
    if (!currentImages.length) return;
    index = (index - 1 + currentImages.length) % currentImages.length;
    render();
  }
  function next() {
    if (!currentImages.length) return;
    index = (index + 1) % currentImages.length;
    render();
  }
  function close() {
    if (!modal) return;
    modal.classList.remove('open');
    setTimeout(() => (modal.style.display = 'none'), 200);
  }
  function modalOpen() {
    return modal && modal.classList.contains('open');
  }

  return { init, open, close, next, prev, modalOpen };
})();

/* ======== Interactions & Handlers ======== */
function attachCardEventHandlers(container = document) {
  // view buttons open modal with destination images + details
  $$('.btn-view', container).forEach(btn => {
    btn.onclick = (e) => {
      const card = e.target.closest('.tm-card');
      if (!card) return;
      const id = card.dataset.id;
      const dest = DESTINATIONS.concat(loadFromStorage(STORAGE_KEYS.USER_RECOMMENDATIONS, [])).find(x => x.id === id);
      if (!dest) return;
      ImageModal.open(dest.images, 0, dest.title + ' — ' + dest.details);
    };
  });

  // favorites toggles
  $$('.btn-fav', container).forEach(btn => {
    btn.onclick = (e) => {
      const card = e.target.closest('.tm-card');
      if (!card) return;
      const id = card.dataset.id;
      toggleFavorite(id);
      updateFavButtons();
    };
  });

  // share buttons
  $$('.btn-share', container).forEach(btn => {
    btn.onclick = async (e) => {
      const card = e.target.closest('.tm-card');
      if (!card) return;
      const id = card.dataset.id;
      const dest = DESTINATIONS.concat(loadFromStorage(STORAGE_KEYS.USER_RECOMMENDATIONS, [])).find(x => x.id === id);
      const shareData = {
        title: dest.title,
        text: `${dest.title} — ${dest.short}`,
        url: location.href + '#'+id
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
        } catch (err) {
          showToast('Share cancelled');
        }
      } else {
        // fallback: copy to clipboard
        navigator.clipboard?.writeText(`${shareData.title}\n${shareData.text}\n${shareData.url}`)
          .then(() => showToast('Link copied to clipboard'))
          .catch(() => showToast('Could not copy link'));
      }
    };
  });
}

/* Favorite logic */
function getFavorites() {
  return loadFromStorage(STORAGE_KEYS.FAVORITES, []);
}
function isFavorite(id) {
  return getFavorites().includes(id);
}
function toggleFavorite(id) {
  const favs = new Set(getFavorites());
  if (favs.has(id)) favs.delete(id);
  else favs.add(id);
  saveToStorage(STORAGE_KEYS.FAVORITES, Array.from(favs));
  showToast(isFavorite(id) ? 'Added to favorites' : 'Removed from favorites');
}
function updateFavButtons() {
  $$('.tm-card').forEach(card => {
    const id = card.dataset.id;
    const btn = $('.btn-fav', card);
    if (!btn) return;
    if (isFavorite(id)) {
      btn.textContent = '♥';
      btn.setAttribute('aria-pressed', 'true');
    } else {
      btn.textContent = '♡';
      btn.setAttribute('aria-pressed', 'false');
    }
  });
}

/* ======== Lazy-loading helper (simple) ======== */
function lazyLoadImagesIn(root = document) {
  const lazyImgs = $$('img.tm-lazy', root);
  lazyImgs.forEach(img => {
    if (img.dataset.src) {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
      img.classList.remove('tm-lazy');
    }
  });
}

/* ======== Search & Filter Controls ======== */
function applyFiltersAndRender(options = {}) {
  const { q = '', type = 'all', country = 'all', sort = 'popular' } = options;
  const userRecs = loadFromStorage(STORAGE_KEYS.USER_RECOMMENDATIONS, []);
  let list = DESTINATIONS.concat(userRecs);

  // filter type
  if (type && type !== 'all') list = list.filter(d => d.type === type);

  // filter country
  if (country && country !== 'all') list = list.filter(d => d.country.toLowerCase() === country.toLowerCase());

  // search
  if (q && q.trim()) {
    const qq = q.trim().toLowerCase();
    list = list.filter(d => (d.title + ' ' + d.short + ' ' + d.details).toLowerCase().includes(qq));
  }

  // sort
  if (sort === 'popular') {
    list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  } else if (sort === 'alpha') {
    list.sort((a, b) => a.title.localeCompare(b.title));
  }

  // Render into sections
  const beachContainer = $('#beaches .image-gallery') || $('#beaches'); // original layout uses images directly
  const templeContainer = $('#temples .image-gallery') || $('#temples');
  const countryContainer = $('#countries .image-gallery') || $('#countries');

  // For each section, pull items of that type
  const beaches = list.filter(d => d.type === 'beach');
  const temples = list.filter(d => d.type === 'temple');
  const countries = list.filter(d => d.type === 'country');

  // Render small card grid or images into each section
  renderCardsInline(beachContainer, beaches);
  renderCardsInline(templeContainer, temples);
  renderCardsInline(countryContainer, countries);

  updateFavButtons();
}

/* Render cards inline inside a target (replaces images). If the original contains only images,
   we will replace with cards so it's interactive. */
function renderCardsInline(container, items) {
  if (!container) return;
  container.innerHTML = '';
  if (!items.length) {
    container.innerHTML = `<p class="tm-empty">No items</p>`;
    return;
  }
  // create grid wrapper
  const grid = document.createElement('div');
  grid.className = 'tm-grid';
  items.forEach(item => {
    grid.appendChild(createCard(item));
  });
  container.appendChild(grid);
  attachCardEventHandlers(container);
  lazyLoadImagesIn(container);
}

/* ======== Recommendation submission (user) ======== */
function initRecommendationForm() {
  // We'll create a small floating form modal to submit recommendations
  // But also wire it to any element with class .tm-recommend-form if present.
  const existing = $('.tm-recommend-form');
  if (existing) {
    wireForm(existing);
    return;
  }
  // Create floating button + modal
  const btn = document.createElement('button');
  btn.className = 'tm-floating-recommend';
  btn.textContent = 'Add Recommendation';
  Object.assign(btn.style, {
    position: 'fixed', right: '20px', bottom: '80px',
    padding: '10px 14px', borderRadius: '10px', background: '#D6A99D', color: '#fff',
    border: 'none', cursor: 'pointer', zIndex: 9998
  });
  document.body.appendChild(btn);

  const modal = document.createElement('div');
  modal.className = 'tm-recommend-modal';
  modal.style.display = 'none';
  modal.innerHTML = `
    <div class="tm-recommend-inner" style="background:#FBF3D5;padding:20px;border-radius:10px;max-width:480px;margin:40px auto;">
      <h3>Add a Recommendation</h3>
      <form class="tm-recommend-form">
        <label>Title<input name="title" required></label>
        <label>Type
          <select name="type">
            <option value="beach">Beach</option>
            <option value="temple">Temple</option>
            <option value="country">Country</option>
          </select>
        </label>
        <label>Country<input name="country" required></label>
        <label>Short description<textarea name="short" required></textarea></label>
        <label>Image URL (optional)<input name="img"></label>
        <div style="display:flex;gap:10px;justify-content:flex-end">
          <button type="button" class="tm-cancel">Cancel</button>
          <button type="submit" class="tm-submit">Submit</button>
        </div>
      </form>
    </div>
  `;
  Object.assign(modal.style, {
    position: 'fixed', left: 0, right: 0, top: 0, bottom: 0, zIndex: 9997,
    display: 'none', alignItems: 'center', justifyContent: 'center', padding: '20px'
  });
  document.body.appendChild(modal);

  btn.addEventListener('click', () => {
    modal.style.display = 'flex';
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  });
  modal.querySelector('.tm-cancel').addEventListener('click', () => modal.style.display = 'none');

  wireForm(modal.querySelector('.tm-recommend-form'));
}

function wireForm(form) {
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const title = fd.get('title').trim();
    const type = fd.get('type');
    const country = fd.get('country').trim();
    const short = fd.get('short').trim();
    const img = (fd.get('img') || '').trim();

    const id = 'u' + Date.now();
    const obj = {
      id,
      type,
      title,
      country,
      short,
      details: short,
      images: img ? [img] : ['images/country1.jpg'],
      popularity: 4.0,
    };

    const arr = loadFromStorage(STORAGE_KEYS.USER_RECOMMENDATIONS, []);
    arr.unshift(obj);
    saveToStorage(STORAGE_KEYS.USER_RECOMMENDATIONS, arr);

    // Close modal if inside one
    const modal = form.closest('.tm-recommend-modal');
    if (modal) modal.style.display = 'none';

    // Add popup confirmation (as required by project tasks)
    showRecommendationPopup();

    // Re-render lists to include the new recommendation
    applyFiltersAndRender(getCurrentControlsState());
    form.reset();
  });
}

/* The required popup upon submitting recommendation */
function showRecommendationPopup() {
  const popup = document.createElement('div');
  popup.className = 'tm-popup-confirm';
  popup.innerHTML = `<div style="background:#fff;padding:18px;border-radius:10px;max-width:320px;text-align:center;">
    <h3>Thank you for leaving a recommendation!</h3>
    <p>Your suggestion was added to the recommendations list.</p>
    <button class="tm-close-popup" style="background:#D6A99D;color:#fff;border:none;padding:8px 12px;border-radius:8px;margin-top:10px;">Close</button>
  </div>`;
  Object.assign(popup.style, {
    position: 'fixed', left: 0, right: 0, top: 0, bottom: 0, display: 'flex',
    alignItems: 'center', justifyContent: 'center', zIndex: 10000, background: 'rgba(0,0,0,0.35)'
  });
  document.body.appendChild(popup);
  $('.tm-close-popup', popup).addEventListener('click', () => popup.remove());

  // Also auto remove after 6s
  setTimeout(() => popup.remove(), 6000);
}

/* ======== Contact form handling ======== */
function wireContactForm() {
  const form = $('.contact-form') || $('form.contact-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    // simple validation
    const name = form.querySelector('input[name="name"]')?.value?.trim();
    const email = form.querySelector('input[name="email"]')?.value?.trim();
    const message = form.querySelector('textarea[name="message"]')?.value?.trim();
    if (!name || !email || !message) {
      showToast('Please fill out all fields');
      return;
    }

    // simulated send: store to localStorage or simply show success
    const contactStore = loadFromStorage('tm_contact_messages', []);
    contactStore.unshift({ name, email, message, date: new Date().toISOString() });
    saveToStorage('tm_contact_messages', contactStore);

    // You could also open mail client as fallback:
    // window.location.href = `mailto:youremail@example.com?subject=Contact from ${encodeURIComponent(name)}&body=${encodeURIComponent(message)}`
    form.reset();
    showToast('Message sent — thank you!');
  });
}

/* ======== Navbar smooth scroll + active link highlight ======== */
function initNavFeatures() {
  const links = $$('.nav-links a') || [];
  links.forEach(a => {
    // smooth scroll for anchor links on the page
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // active link on scroll
  const sections = ['#beaches', '#temples', '#countries', '.hero'].map(s => document.querySelector(s)).filter(Boolean);
  window.addEventListener('scroll', () => {
    const top = window.scrollY + 120;
    let activeFound = false;
    sections.forEach(sec => {
      const id = sec.id || sec.className || '';
      const link = $(`.nav-links a[href="${sec.id ? sec.id : '#'}"]`);
      const rect = sec.getBoundingClientRect();
      const offsetTop = window.scrollY + rect.top;
      if (top >= offsetTop && top < offsetTop + sec.offsetHeight) {
        // highlight nav item that matches section title if exists
        activeFound = true;
      }
    });
    // simple approach: highlight Home when near top
    const homeLink = $('.nav-links a[href="index.html"]') || $('.nav-links a[href="index.html"]');
    const aboutLink = $('.nav-links a[href="about.html"]');
    const contactLink = $('.nav-links a[href="contact.html"]');
    // If on other pages, keep their active class (we added in HTML)
    // Nothing else required here for this simple project
  });
}

/* ======== Controls state reading (search/filter UI assumed to exist or created by script) ======== */
function getCurrentControlsState() {
  const q = $('#tm-search')?.value || '';
  const type = $('#tm-filter-type')?.value || 'all';
  const country = $('#tm-filter-country')?.value || 'all';
  const sort = $('#tm-sort')?.value || 'popular';
  return { q, type, country, sort };
}

/* Creates a small control bar above lists if not provided in HTML */
function ensureControlBar() {
  // Place at top of first recommendation section (or body top)
  const container = document.querySelector('main') || document.body;
  if ($('#tm-control-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'tm-control-bar';
  bar.className = 'tm-control-bar';
  bar.innerHTML = `
    <div class="tm-controls-inner" style="max-width:1100px;margin:18px auto;display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:center">
      <input id="tm-search" placeholder="Search destinations..." style="padding:8px 12px;border-radius:8px;border:1px solid #D6DAC8;min-width:180px">
      <select id="tm-filter-type" style="padding:8px;border-radius:8px;border:1px solid #D6DAC8">
        <option value="all">All types</option>
        <option value="beach">Beaches</option>
        <option value="temple">Temples</option>
        <option value="country">Countries</option>
      </select>
      <select id="tm-filter-country" style="padding:8px;border-radius:8px;border:1px solid #D6DAC8">
        <option value="all">All countries</option>
      </select>
      <select id="tm-sort" style="padding:8px;border-radius:8px;border:1px solid #D6DAC8">
        <option value="popular">Sort: Popular</option>
        <option value="alpha">Sort: A–Z</option>
      </select>
      <button id="tm-show-favs" style="background:#D6A99D;color:#fff;border:none;padding:8px 10px;border-radius:8px">Favorites</button>
    </div>
  `;
  container.prepend(bar);

  // populate country dropdown with unique countries
  const countrySelect = $('#tm-filter-country');
  const countries = Array.from(new Set(DESTINATIONS.map(d => d.country).concat(loadFromStorage(STORAGE_KEYS.USER_RECOMMENDATIONS, []).map(d => d.country)))).sort();
  countries.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    countrySelect.appendChild(opt);
  });

  // events
  $('#tm-search').addEventListener('input', debounce(() => {
    applyFiltersAndRender(getCurrentControlsState());
  }, 300));
  $('#tm-filter-type').addEventListener('change', () => applyFiltersAndRender(getCurrentControlsState()));
  $('#tm-filter-country').addEventListener('change', () => applyFiltersAndRender(getCurrentControlsState()));
  $('#tm-sort').addEventListener('change', () => applyFiltersAndRender(getCurrentControlsState()));
  $('#tm-show-favs').addEventListener('click', () => showFavoritesView());
}

/* Debounce */
function debounce(fn, wait=200) {
  let t;
  return function(...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}

/* Favorites view */
function showFavoritesView() {
  const favs = getFavorites();
  if (!favs.length) {
    showToast('No favorites yet');
    return;
  }
  // collect items
  const items = DESTINATIONS.concat(loadFromStorage(STORAGE_KEYS.USER_RECOMMENDATIONS, [])).filter(d => favs.includes(d.id));
  // use modal-like overlay to display
  const overlay = document.createElement('div');
  overlay.style = 'position:fixed;left:0;right:0;top:0;bottom:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:10001;padding:20px';
  const inner = document.createElement('div');
  inner.style = 'background:#FBF3D5;padding:20px;border-radius:12px;max-width:1000px;width:100%;max-height:90vh;overflow:auto';
  inner.innerHTML = `<h3>Your Favorites</h3><div class="tm-grid"></div><div style="text-align:right;margin-top:10px"><button class="tm-close">Close</button></div>`;
  overlay.appendChild(inner);
  document.body.appendChild(overlay);
  renderList(inner.querySelector('.tm-grid'), items);
  inner.querySelector('.tm-close').addEventListener('click', () => overlay.remove());
}

/* ======== Init on DOM ready ======== */
document.addEventListener('DOMContentLoaded', () => {
  // If the home sections exist, render content into them
  applyFiltersAndRender({ q: '', type: 'all', country: 'all', sort: 'popular' });

  // Attach form handling (contact)
  wireContactForm();

  // Recommendation submission UI
  initRecommendationForm();

  // Create control bar (search/filter)
  ensureControlBar();

  // init nav features
  initNavFeatures();

  // init image modal (create DOM)
  ImageModal.init();

  // update fav buttons initially
  updateFavButtons();

  // Add minimal CSS for tm-grid/tm-card etc if not present (so script works even if CSS incomplete)
  injectMinimalRuntimeStyles();
});

/* ======== Minimal runtime CSS injection (guards when page CSS missing) ======== */
function injectMinimalRuntimeStyles() {
  if ($('#tm-runtime-styles')) return;
  const css = `
    .tm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px;padding:18px}
    .tm-card{background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,0.08);display:flex;flex-direction:column}
    .tm-card-media img{width:100%;height:180px;object-fit:cover}
    .tm-card-body{padding:14px;flex:1;display:flex;flex-direction:column;gap:8px}
    .tm-card-body h3{margin:0;font-size:18px;color:#333}
    .tm-meta{display:flex;gap:8px;font-size:13px;color:#666;align-items:center}
    .tm-card-actions{margin-top:auto;display:flex;gap:8px;justify-content:flex-end}
    .tm-card-actions button{padding:8px 10px;border-radius:8px;border:1px solid #eee;background:transparent;cursor:pointer}
    .tm-modal{position:fixed;left:0;top:0;right:0;bottom:0;display:none;align-items:center;justify-content:center;z-index:10000}
    .tm-modal.open{display:flex}
    .tm-modal-inner{position:relative;outline:none}
    .tm-modal-img{max-width:90vw;max-height:80vh;border-radius:8px}
    .tm-modal-close{position:absolute;right:-10px;top:-10px;background:#D6A99D;color:#fff;border:none;border-radius:50%;width:36px;height:36px;cursor:pointer}
    .tm-control-bar{padding:10px 0}
    .tm-empty{color:#666;padding:18px}
  `;
  const s = document.createElement('style');
  s.id = 'tm-runtime-styles';
  s.textContent = css;
  document.head.appendChild(s);
}

/* ======== End of script ======== */
