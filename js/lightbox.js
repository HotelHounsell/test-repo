/**
 * ============================================================================
 * LIGHTBOX.JS - Cinematic Fullscreen Media Viewer, Video Player & Slideshow
 * ============================================================================
 */

(function () {
  'use strict';

  // Lightbox State
  let activeList = [];
  let currentIndex = 0;
  let isSlideshowActive = false;
  let slideshowTimer = null;
  let slideshowProgressTimer = null;
  let currentZoom = 1;
  let isDragging = false;
  let startX = 0, startY = 0, translateX = 0, translateY = 0;
  let touchStartX = 0, touchEndX = 0;

  // DOM Elements
  const modal = document.getElementById('lightbox-modal');
  const viewport = document.getElementById('lightbox-viewport');
  const drawer = document.getElementById('lightbox-drawer');
  const progressBar = document.getElementById('slideshow-progress');

  // Controls
  const btnClose = document.getElementById('lb-btn-close');
  const btnPrev = document.getElementById('lb-btn-prev');
  const btnNext = document.getElementById('lb-btn-next');
  const btnSlideshow = document.getElementById('lb-btn-slideshow');
  const btnFavorite = document.getElementById('lb-btn-favorite');
  const btnZoomIn = document.getElementById('lb-btn-zoom-in');
  const btnZoomReset = document.getElementById('lb-btn-zoom-reset');
  const btnInfo = document.getElementById('lb-btn-info');
  const btnDownload = document.getElementById('lb-btn-download');
  const btnStartSlideshow = document.getElementById('btn-start-slideshow');
  const btnCopyItemLink = document.getElementById('btn-copy-item-link');

  // Metadata Display
  const currentIndexLabel = document.getElementById('lightbox-current-index');
  const totalCountLabel = document.getElementById('lightbox-total-count');
  const typeBadge = document.getElementById('lightbox-type-badge');
  const itemTitle = document.getElementById('lb-item-title');
  const itemAlbum = document.getElementById('lb-item-album');
  const itemDesc = document.getElementById('lb-item-desc');
  const itemDate = document.getElementById('lb-item-date');
  const itemLocation = document.getElementById('lb-item-location');
  const itemResolution = document.getElementById('lb-item-resolution');
  const itemGear = document.getElementById('lb-item-gear');
  const itemTags = document.getElementById('lb-item-tags');

  /**
   * Open Lightbox with item ID and list
   */
  function openLightbox(itemId, list = null) {
    activeList = list && list.length ? list : (window.MEDIA_CATALOG || []);
    const foundIndex = activeList.findIndex(i => i.id === itemId);
    currentIndex = foundIndex !== -1 ? foundIndex : 0;

    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');

    renderCurrentItem();
  }

  /**
   * Close Lightbox
   */
  function closeLightbox() {
    stopSlideshow();
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');

    // Clean up video if playing
    const video = viewport.querySelector('video');
    if (video) {
      video.pause();
      video.src = '';
    }

    viewport.innerHTML = '';
  }

  /**
   * Render active item in viewport and update info drawer
   */
  function renderCurrentItem() {
    if (!activeList.length) return;
    const item = activeList[currentIndex];
    if (!item) return;

    // Reset zoom and panning
    resetZoom();

    // Update Counter & Badge
    if (currentIndexLabel) currentIndexLabel.textContent = currentIndex + 1;
    if (totalCountLabel) totalCountLabel.textContent = activeList.length;
    if (typeBadge) {
      typeBadge.textContent = item.type === 'video' ? 'Video' : 'Photo';
      typeBadge.style.color = item.type === 'video' ? '#f87171' : 'var(--accent-hover)';
    }

    // Toggle Photo-only controls
    const photoControls = document.querySelectorAll('.photo-only');
    photoControls.forEach(el => el.classList.toggle('hidden', item.type === 'video'));

    // Render Media Element
    viewport.innerHTML = '';

    if (item.type === 'video') {
      const videoWrapper = document.createElement('div');
      videoWrapper.className = 'lightbox-video-wrapper';

      const video = document.createElement('video');
      video.className = 'lightbox-video';
      video.src = item.src;
      video.poster = item.thumb;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;

      videoWrapper.appendChild(video);
      viewport.appendChild(videoWrapper);
    } else {
      const img = document.createElement('img');
      img.className = 'lightbox-image';
      img.src = item.src;
      img.alt = item.title;

      setupImageZoom(img);
      viewport.appendChild(img);
    }

    // Update Favorite button
    updateFavoriteButton(item.id);

    // Update Info Drawer
    if (itemTitle) itemTitle.textContent = item.title;
    if (itemAlbum) itemAlbum.textContent = item.album || 'Featured';
    if (itemDesc) itemDesc.textContent = item.description || 'No description provided.';
    if (itemDate) itemDate.textContent = item.date || '—';
    if (itemLocation) itemLocation.textContent = item.location || '—';
    if (itemResolution) itemResolution.textContent = item.resolution || '—';
    if (itemGear) itemGear.textContent = item.camera || '—';

    // Tags
    if (itemTags) {
      itemTags.innerHTML = '';
      if (Array.isArray(item.tags)) {
        item.tags.forEach(tag => {
          const tagSpan = document.createElement('span');
          tagSpan.className = 'drawer-tag';
          tagSpan.textContent = '#' + tag;
          itemTags.appendChild(tagSpan);
        });
      }
    }

    // Download button link & permission check
    if (btnDownload) {
      const session = window.GalleryAuth?.getSession();
      const allowDownload = session?.canDownload !== false && window.GALLERY_CONFIG?.features?.enableDownloads !== false;

      if (allowDownload) {
        btnDownload.href = item.src;
        btnDownload.setAttribute('download', `${item.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}.${item.type === 'video' ? 'mp4' : 'jpg'}`);
        btnDownload.classList.remove('hidden');
      } else {
        btnDownload.classList.add('hidden');
      }
    }
  }

  /**
   * Navigation: Next / Previous
   */
  function navigateNext() {
    if (!activeList.length) return;
    currentIndex = (currentIndex + 1) % activeList.length;
    renderCurrentItem();
  }

  function navigatePrev() {
    if (!activeList.length) return;
    currentIndex = (currentIndex - 1 + activeList.length) % activeList.length;
    renderCurrentItem();
  }

  /**
   * Image Pan & Zoom
   */
  function setupImageZoom(img) {
    currentZoom = 1;
    translateX = 0;
    translateY = 0;

    img.addEventListener('mousedown', (e) => {
      if (currentZoom <= 1) return;
      isDragging = true;
      startX = e.clientX - translateX;
      startY = e.clientY - translateY;
      img.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      translateX = e.clientX - startX;
      translateY = e.clientY - startY;
      applyTransform(img);
    });

    window.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        img.classList.remove('is-dragging');
      }
    });

    // Double click to toggle 2x zoom
    img.addEventListener('dblclick', () => {
      if (currentZoom === 1) {
        zoomIn();
      } else {
        resetZoom();
      }
    });
  }

  function zoomIn() {
    const img = viewport.querySelector('.lightbox-image');
    if (!img) return;
    currentZoom = Math.min(currentZoom + 0.5, 3.5);
    applyTransform(img);
  }

  function resetZoom() {
    currentZoom = 1;
    translateX = 0;
    translateY = 0;
    const img = viewport.querySelector('.lightbox-image');
    if (img) applyTransform(img);
  }

  function applyTransform(img) {
    if (!img) return;
    img.classList.toggle('is-zoomed', currentZoom > 1);
    img.style.transform = `scale(${currentZoom}) translate(${translateX / currentZoom}px, ${translateY / currentZoom}px)`;
  }

  /**
   * Favorite Toggle
   */
  function updateFavoriteButton(itemId) {
    if (!btnFavorite) return;
    const isFav = window.MediaGallery && window.MediaGallery.isFavorite(itemId);
    btnFavorite.classList.toggle('active', isFav);
    const svg = btnFavorite.querySelector('svg');
    if (svg) svg.style.fill = isFav ? '#ef4444' : 'transparent';
    if (svg) svg.style.stroke = isFav ? '#ef4444' : 'currentColor';
  }

  /**
   * Slideshow Mode
   */
  function toggleSlideshow() {
    if (isSlideshowActive) {
      stopSlideshow();
    } else {
      startSlideshow();
    }
  }

  function startSlideshow() {
    if (!activeList.length) return;
    isSlideshowActive = true;
    updateSlideshowUI(true);

    const intervalSec = window.GALLERY_CONFIG?.features?.slideshowIntervalSec || 5;
    const totalMs = intervalSec * 1000;
    let elapsedMs = 0;

    if (progressBar) progressBar.style.width = '0%';

    slideshowProgressTimer = setInterval(() => {
      elapsedMs += 100;
      const pct = Math.min((elapsedMs / totalMs) * 100, 100);
      if (progressBar) progressBar.style.width = pct + '%';
    }, 100);

    slideshowTimer = setInterval(() => {
      elapsedMs = 0;
      if (progressBar) progressBar.style.width = '0%';
      navigateNext();
    }, totalMs);

    if (window.showToast) {
      window.showToast(`Slideshow started (${intervalSec}s per slide)`, 'info');
    }
  }

  function stopSlideshow() {
    isSlideshowActive = false;
    clearInterval(slideshowTimer);
    clearInterval(slideshowProgressTimer);
    slideshowTimer = null;
    slideshowProgressTimer = null;

    if (progressBar) progressBar.style.width = '0%';
    updateSlideshowUI(false);
  }

  function updateSlideshowUI(active) {
    if (!btnSlideshow) return;
    btnSlideshow.classList.toggle('active', active);
    const playIcon = btnSlideshow.querySelector('.icon-play');
    const pauseIcon = btnSlideshow.querySelector('.icon-pause');
    if (playIcon && pauseIcon) {
      playIcon.classList.toggle('hidden', active);
      pauseIcon.classList.toggle('hidden', !active);
    }
  }

  /**
   * Setup Listeners
   */
  function setupLightboxEvents() {
    if (btnClose) btnClose.addEventListener('click', closeLightbox);
    if (btnNext) btnNext.addEventListener('click', navigateNext);
    if (btnPrev) btnPrev.addEventListener('click', navigatePrev);

    if (btnZoomIn) btnZoomIn.addEventListener('click', zoomIn);
    if (btnZoomReset) btnZoomReset.addEventListener('click', resetZoom);

    if (btnInfo) {
      btnInfo.addEventListener('click', () => {
        drawer.classList.toggle('open');
        btnInfo.classList.toggle('active', drawer.classList.contains('open'));
      });
    }

    if (btnFavorite) {
      btnFavorite.addEventListener('click', () => {
        const item = activeList[currentIndex];
        if (item && window.MediaGallery) {
          window.MediaGallery.toggleFavorite(item.id);
          updateFavoriteButton(item.id);
        }
      });
    }

    if (btnSlideshow) {
      btnSlideshow.addEventListener('click', toggleSlideshow);
    }

    if (btnStartSlideshow) {
      btnStartSlideshow.addEventListener('click', () => {
        const filtered = window.MediaGallery ? window.MediaGallery.getFilteredItems() : window.MEDIA_CATALOG;
        if (filtered.length) {
          openLightbox(filtered[0].id, filtered);
          startSlideshow();
        }
      });
    }

    // Direct Link Copy button
    if (btnCopyItemLink) {
      btnCopyItemLink.addEventListener('click', () => {
        const item = activeList[currentIndex];
        if (!item) return;

        const url = new URL(window.location.href);
        url.searchParams.set('item', item.id);
        navigator.clipboard.writeText(url.toString()).then(() => {
          if (window.showToast) window.showToast('Direct item link copied!', 'success');
        }).catch(() => {
          prompt('Direct link:', url.toString());
        });
      });
    }

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('active')) return;

      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        navigateNext();
      } else if (e.key === 'ArrowLeft') {
        navigatePrev();
      } else if (e.key === 'f' || e.key === 'F') {
        if (btnFavorite) btnFavorite.click();
      } else if (e.key === 'i' || e.key === 'I') {
        if (btnInfo) btnInfo.click();
      } else if (e.key === 's' || e.key === 'S') {
        toggleSlideshow();
      } else if (e.key === ' ') {
        // Space toggles video play/pause
        const video = viewport.querySelector('video');
        if (video) {
          e.preventDefault();
          if (video.paused) video.play(); else video.pause();
        }
      }
    });

    // Touch Swipe Navigation for mobile
    modal.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    modal.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      handleTouchSwipe();
    }, { passive: true });
  }

  function handleTouchSwipe() {
    const swipeThreshold = 50;
    if (touchEndX < touchStartX - swipeThreshold) {
      // Swiped Left -> Next
      navigateNext();
    } else if (touchEndX > touchStartX + swipeThreshold) {
      // Swiped Right -> Prev
      navigatePrev();
    }
  }

  // Initialize
  setupLightboxEvents();

  // Public Lightbox API
  window.Lightbox = {
    open: openLightbox,
    close: closeLightbox,
    next: navigateNext,
    prev: navigatePrev,
    startSlideshow: startSlideshow,
    stopSlideshow: stopSlideshow
  };

})();
