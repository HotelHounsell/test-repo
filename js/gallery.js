/**
 * ============================================================================
 * GALLERY.JS - Media Grid Controller, Filtering, Search & Favorites
 * ============================================================================
 */

(function () {
  'use strict';

  const FAVORITES_STORAGE_KEY = 'gallery_user_favorites';
  const THEME_STORAGE_KEY = 'gallery_theme_preference';

  // State
  let currentFilter = 'all';      // 'all' | 'photo' | 'video' | 'favorite'
  let currentAlbum = 'all';       // 'all' | string
  let currentSearchQuery = '';
  let currentSort = 'newest';     // 'newest' | 'oldest' | 'title-asc' | 'title-desc'
  let currentLayout = 'masonry';  // 'masonry' | 'grid'
  let favorites = new Set();
  let filteredItems = [];
  let userSession = null;

  // DOM Elements
  const mediaGrid = document.getElementById('media-grid');
  const emptyState = document.getElementById('empty-state');
  const resultsCountText = document.getElementById('results-count-text');
  const btnResetFilters = document.getElementById('btn-reset-filters');
  const btnEmptyReset = document.getElementById('btn-empty-reset');
  const searchInput = document.getElementById('gallery-search-input');
  const btnClearSearch = document.getElementById('btn-clear-search');
  const sortSelect = document.getElementById('gallery-sort-select');
  const albumChipsContainer = document.getElementById('album-chips-container');
  const typeFilterGroup = document.getElementById('type-filter-group');
  const btnLayoutMasonry = document.getElementById('btn-layout-masonry');
  const btnLayoutGrid = document.getElementById('btn-layout-grid');
  const btnToggleTheme = document.getElementById('btn-toggle-theme');
  const toastContainer = document.getElementById('toast-container');

  // Hero Stats Elements
  const statTotal = document.getElementById('stat-total-count');
  const statPhoto = document.getElementById('stat-photo-count');
  const statVideo = document.getElementById('stat-video-count');
  const statAlbum = document.getElementById('stat-album-count');

  // Badges
  const badgeAll = document.getElementById('badge-count-all');
  const badgePhotos = document.getElementById('badge-count-photos');
  const badgeVideos = document.getElementById('badge-count-videos');
  const badgeFavorites = document.getElementById('badge-count-favorites');

  /**
   * Load saved favorites from localStorage
   */
  function loadFavorites() {
    try {
      const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (stored) {
        favorites = new Set(JSON.parse(stored));
      }
    } catch (e) {
      favorites = new Set();
    }
  }

  /**
   * Persist favorites
   */
  function saveFavorites() {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(Array.from(favorites)));
    } catch (e) {}
  }

  /**
   * Toggle favorite item
   */
  function toggleFavorite(itemId, e) {
    if (e) e.stopPropagation();
    itemId = Number(itemId);

    if (favorites.has(itemId)) {
      favorites.delete(itemId);
      showToast('Removed from favorites', 'info');
    } else {
      favorites.add(itemId);
      showToast('Added to your favorites ❤️', 'success');
    }

    saveFavorites();
    updateBadges();

    // Re-render favorite state on cards
    const cardBtns = document.querySelectorAll(`.card-favorite-btn[data-id="${itemId}"]`);
    cardBtns.forEach(btn => btn.classList.toggle('favorited', favorites.has(itemId)));

    // If currently filtering by favorites, refresh view
    if (currentFilter === 'favorite') {
      applyFilters();
    }
  }

  /**
   * Display Toast Notification
   */
  window.showToast = function (message, type = 'info') {
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('hiding');
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  };

  /**
   * Update count badges & hero statistics
   */
  function updateBadges() {
    const catalog = window.MEDIA_CATALOG || [];
    const photosCount = catalog.filter(i => i.type === 'photo').length;
    const videosCount = catalog.filter(i => i.type === 'video').length;
    const favCount = catalog.filter(i => favorites.has(i.id)).length;
    const uniqueAlbums = new Set(catalog.map(i => i.album).filter(Boolean)).size;

    if (badgeAll) badgeAll.textContent = catalog.length;
    if (badgePhotos) badgePhotos.textContent = photosCount;
    if (badgeVideos) badgeVideos.textContent = videosCount;
    if (badgeFavorites) badgeFavorites.textContent = favCount;

    if (statTotal) statTotal.textContent = catalog.length;
    if (statPhoto) statPhoto.textContent = photosCount;
    if (statVideo) statVideo.textContent = videosCount;
    if (statAlbum) statAlbum.textContent = uniqueAlbums;
  }

  /**
   * Build Album selection chips dynamically
   */
  function buildAlbumChips() {
    if (!albumChipsContainer) return;
    const catalog = window.MEDIA_CATALOG || [];
    const albums = Array.from(new Set(catalog.map(i => i.album).filter(Boolean)));

    albumChipsContainer.innerHTML = '';

    // "All Collections" chip
    const allChip = document.createElement('button');
    allChip.className = `album-chip ${currentAlbum === 'all' ? 'active' : ''}`;
    allChip.setAttribute('data-album', 'all');
    allChip.textContent = 'All Collections';
    allChip.addEventListener('click', () => selectAlbum('all'));
    albumChipsContainer.appendChild(allChip);

    // Each unique album chip
    albums.forEach(album => {
      const chip = document.createElement('button');
      chip.className = `album-chip ${currentAlbum === album ? 'active' : ''}`;
      chip.setAttribute('data-album', album);
      chip.textContent = album;
      chip.addEventListener('click', () => selectAlbum(album));
      albumChipsContainer.appendChild(chip);
    });
  }

  function selectAlbum(album) {
    currentAlbum = album;
    const chips = albumChipsContainer.querySelectorAll('.album-chip');
    chips.forEach(c => c.classList.toggle('active', c.getAttribute('data-album') === album));
    applyFilters();
  }

  /**
   * Filter and Sort Catalog Items
   */
  function applyFilters() {
    const catalog = window.MEDIA_CATALOG || [];

    filteredItems = catalog.filter(item => {
      // 1. Type filter
      if (currentFilter === 'photo' && item.type !== 'photo') return false;
      if (currentFilter === 'video' && item.type !== 'video') return false;
      if (currentFilter === 'favorite' && !favorites.has(item.id)) return false;

      // 2. Album filter
      if (currentAlbum !== 'all' && item.album !== currentAlbum) return false;

      // 3. Search query
      if (currentSearchQuery) {
        const q = currentSearchQuery.toLowerCase();
        const inTitle = item.title?.toLowerCase().includes(q);
        const inDesc = item.description?.toLowerCase().includes(q);
        const inLoc = item.location?.toLowerCase().includes(q);
        const inAlbum = item.album?.toLowerCase().includes(q);
        const inTags = Array.isArray(item.tags) && item.tags.some(t => t.toLowerCase().includes(q));

        if (!inTitle && !inDesc && !inLoc && !inAlbum && !inTags) return false;
      }

      return true;
    });

    // Sort items
    filteredItems.sort((a, b) => {
      if (currentSort === 'newest') {
        return new Date(b.date || 0) - new Date(a.date || 0);
      }
      if (currentSort === 'oldest') {
        return new Date(a.date || 0) - new Date(b.date || 0);
      }
      if (currentSort === 'title-asc') {
        return (a.title || '').localeCompare(b.title || '');
      }
      if (currentSort === 'title-desc') {
        return (b.title || '').localeCompare(a.title || '');
      }
      return 0;
    });

    renderGrid();
  }

  /**
   * Render Media Cards in Grid
   */
  function renderGrid() {
    if (!mediaGrid) return;
    mediaGrid.innerHTML = '';

    const hasActiveFilters = currentFilter !== 'all' || currentAlbum !== 'all' || !!currentSearchQuery;
    if (btnResetFilters) {
      btnResetFilters.classList.toggle('hidden', !hasActiveFilters);
    }

    if (resultsCountText) {
      resultsCountText.textContent = `Showing ${filteredItems.length} of ${(window.MEDIA_CATALOG || []).length} items`;
    }

    if (filteredItems.length === 0) {
      if (emptyState) emptyState.classList.remove('hidden');
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');

    filteredItems.forEach((item, index) => {
      const isFav = favorites.has(item.id);
      const isVideo = item.type === 'video';

      const card = document.createElement('article');
      card.className = 'media-card';
      card.setAttribute('data-id', item.id);
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `View ${item.title}`);

      card.innerHTML = `
        <div class="media-thumb-wrapper">
          <img 
            src="${item.thumb || item.src}" 
            alt="${item.title}" 
            class="media-thumb" 
            loading="lazy"
          />
          <div class="media-overlay"></div>

          <!-- Top Badges -->
          <div class="card-top-badges">
            <span class="badge-pill ${isVideo ? 'badge-video' : 'badge-photo'}">
              ${isVideo ? `
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3"></polygon>
                </svg>
                <span>${item.duration || 'VIDEO'}</span>
              ` : `
                <span>PHOTO</span>
              `}
            </span>
            ${item.album ? `<span class="badge-pill badge-album">${item.album}</span>` : ''}
          </div>

          ${isVideo ? `
            <div class="video-play-hint" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            </div>
          ` : ''}

          <!-- Favorite Button -->
          <button 
            type="button" 
            class="card-favorite-btn ${isFav ? 'favorited' : ''}" 
            data-id="${item.id}"
            title="${isFav ? 'Remove from favorites' : 'Add to favorites'}"
            aria-label="Favorite"
          >
            <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </button>
        </div>

        <div class="media-card-body">
          <h3 class="card-title">${item.title}</h3>
          <p class="card-desc">${item.description || ''}</p>
          <div class="card-meta-line">
            <span>${item.location || item.date || ''}</span>
            <span class="card-meta-tag">${item.tags && item.tags[0] ? '#' + item.tags[0] : ''}</span>
          </div>
        </div>
      `;

      // Card Click -> Open Lightbox
      card.addEventListener('click', (e) => {
        // Prevent opening lightbox if clicking favorite button
        if (e.target.closest('.card-favorite-btn')) return;
        if (window.Lightbox && typeof window.Lightbox.open === 'function') {
          window.Lightbox.open(item.id, filteredItems);
        }
      });

      // Keyboard accessibility (Enter / Space opens card)
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (window.Lightbox) window.Lightbox.open(item.id, filteredItems);
        }
      });

      // Favorite toggle click
      const favBtn = card.querySelector('.card-favorite-btn');
      if (favBtn) {
        favBtn.addEventListener('click', (e) => toggleFavorite(item.id, e));
      }

      mediaGrid.appendChild(card);
    });
  }

  /**
   * Reset all filters
   */
  function resetFilters() {
    currentFilter = 'all';
    currentAlbum = 'all';
    currentSearchQuery = '';
    if (searchInput) searchInput.value = '';
    if (btnClearSearch) btnClearSearch.classList.add('hidden');

    // Reset pills
    if (typeFilterGroup) {
      typeFilterGroup.querySelectorAll('.filter-pill').forEach(p => {
        p.classList.toggle('active', p.getAttribute('data-filter') === 'all');
      });
    }

    // Reset album chips
    if (albumChipsContainer) {
      albumChipsContainer.querySelectorAll('.album-chip').forEach(c => {
        c.classList.toggle('active', c.getAttribute('data-album') === 'all');
      });
    }

    applyFilters();
  }

  /**
   * Theme Switcher
   */
  function initTheme() {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 
      window.GALLERY_CONFIG?.features?.defaultTheme || 'dark';
    
    setTheme(savedTheme);

    if (btnToggleTheme) {
      btnToggleTheme.addEventListener('click', () => {
        const activeTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        const nextTheme = activeTheme === 'dark' ? 'light' : 'dark';
        setTheme(nextTheme);
        showToast(`Switched to ${nextTheme} theme`, 'info');
      });
    }
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    if (btnToggleTheme) {
      const sun = btnToggleTheme.querySelector('.icon-sun');
      const moon = btnToggleTheme.querySelector('.icon-moon');
      if (sun && moon) {
        sun.classList.toggle('hidden', theme === 'dark');
        moon.classList.toggle('hidden', theme === 'light');
      }
    }
  }

  /**
   * Setup Event Handlers
   */
  function setupEvents() {
    // Type Filters (All, Photos, Videos, Favorites)
    if (typeFilterGroup) {
      typeFilterGroup.querySelectorAll('.filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          typeFilterGroup.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          currentFilter = pill.getAttribute('data-filter') || 'all';
          applyFilters();
        });
      });
    }

    // Search Input
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        currentSearchQuery = searchInput.value.trim();
        if (btnClearSearch) {
          btnClearSearch.classList.toggle('hidden', !currentSearchQuery);
        }
        applyFilters();
      });
    }

    if (btnClearSearch) {
      btnClearSearch.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        currentSearchQuery = '';
        btnClearSearch.classList.add('hidden');
        applyFilters();
      });
    }

    // Sort Dropdown
    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        currentSort = sortSelect.value;
        applyFilters();
      });
    }

    // Layout Toggles
    if (btnLayoutMasonry && btnLayoutGrid) {
      btnLayoutMasonry.addEventListener('click', () => {
        currentLayout = 'masonry';
        btnLayoutMasonry.classList.add('active');
        btnLayoutGrid.classList.remove('active');
        mediaGrid.className = 'media-grid layout-masonry';
      });

      btnLayoutGrid.addEventListener('click', () => {
        currentLayout = 'grid';
        btnLayoutGrid.classList.add('active');
        btnLayoutMasonry.classList.remove('active');
        mediaGrid.className = 'media-grid layout-grid';
      });
    }

    // Reset Buttons
    if (btnResetFilters) btnResetFilters.addEventListener('click', resetFilters);
    if (btnEmptyReset) btnEmptyReset.addEventListener('click', resetFilters);
  }

  /**
   * Initialize Gallery (called when session is unlocked)
   */
  function initGallery(sessionData) {
    userSession = sessionData;
    loadFavorites();
    initTheme();
    updateBadges();
    buildAlbumChips();
    setupEvents();
    applyFilters();

    // Check if URL has a specific item deep-link (?item=3)
    const urlParams = new URLSearchParams(window.location.search);
    const targetItemId = urlParams.get('item');
    if (targetItemId && window.Lightbox) {
      setTimeout(() => {
        window.Lightbox.open(Number(targetItemId), window.MEDIA_CATALOG);
      }, 200);
    }
  }

  // Public API
  window.MediaGallery = {
    init: initGallery,
    refresh: applyFilters,
    getFilteredItems: () => filteredItems,
    isFavorite: (id) => favorites.has(Number(id)),
    toggleFavorite: toggleFavorite
  };

})();
