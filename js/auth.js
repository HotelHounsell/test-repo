/**
 * ============================================================================
 * AUTH.JS - Invite Gate Verification, Magic Link & Session Manager
 * ============================================================================
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'private_gallery_session';
  const REMEMBER_KEY = 'private_gallery_remembered';

  // DOM Elements
  const gateOverlay = document.getElementById('invite-gate');
  const gateCard = document.querySelector('.gate-card');
  const gateForm = document.getElementById('gate-form');
  const inviteInput = document.getElementById('invite-code-input');
  const togglePassBtn = document.getElementById('toggle-password-visibility');
  const eyeOpen = togglePassBtn ? togglePassBtn.querySelector('.eye-open') : null;
  const eyeClosed = togglePassBtn ? togglePassBtn.querySelector('.eye-closed') : null;
  const rememberCheckbox = document.getElementById('remember-me-checkbox');
  const errorMsg = document.getElementById('gate-error-message');
  const appContainer = document.getElementById('app-container');
  const btnLockGallery = document.getElementById('btn-lock-gallery');
  const demoChips = document.querySelectorAll('.demo-chip');

  // Header display elements
  const guestTierLabel = document.getElementById('guest-tier-label');
  const guestNameLabel = document.getElementById('guest-name-label');
  const gateOwnerName = document.getElementById('gate-owner-name');
  const footerOwnerName = document.getElementById('footer-owner-name');

  /**
   * Helper to compute SHA-256 hash (Web Crypto API)
   */
  async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Check if an entered code matches configured invites
   */
  function findInviteMatch(code) {
    if (!code) return null;
    const cleanCode = code.trim().toUpperCase();
    const invites = window.GALLERY_CONFIG?.invites || [];

    for (const inv of invites) {
      if (inv.code.toUpperCase() === cleanCode) {
        // Check expiration
        if (inv.expires) {
          const expDate = new Date(inv.expires);
          if (new Date() > expDate) {
            return { error: 'This invitation passcode expired on ' + inv.expires };
          }
        }
        return inv;
      }
    }
    return null;
  }

  /**
   * Save session to storage
   */
  function saveSession(inviteData, remember) {
    const sessionObj = {
      unlockedAt: Date.now(),
      code: inviteData.code,
      label: inviteData.label,
      guestName: inviteData.guestName,
      canDownload: inviteData.canDownload !== false,
      remember: !!remember
    };

    const sessionStr = JSON.stringify(sessionObj);
    sessionStorage.setItem(STORAGE_KEY, sessionStr);

    if (remember) {
      localStorage.setItem(REMEMBER_KEY, sessionStr);
    } else {
      localStorage.removeItem(REMEMBER_KEY);
    }
  }

  /**
   * Retrieve active session if valid
   */
  function getActiveSession() {
    // 1. Check sessionStorage (active tab)
    const sessionStr = sessionStorage.getItem(STORAGE_KEY);
    if (sessionStr) {
      try { return JSON.parse(sessionStr); } catch (e) {}
    }

    // 2. Check localStorage (persistent remember me)
    const remStr = localStorage.getItem(REMEMBER_KEY);
    if (remStr) {
      try {
        const sessionObj = JSON.parse(remStr);
        // Verify expiry if configured
        const days = window.GALLERY_CONFIG?.features?.rememberSessionDays || 30;
        const maxAgeMs = days * 24 * 60 * 60 * 1000;
        if (Date.now() - sessionObj.unlockedAt < maxAgeMs) {
          sessionStorage.setItem(STORAGE_KEY, remStr);
          return sessionObj;
        } else {
          localStorage.removeItem(REMEMBER_KEY);
        }
      } catch (e) {}
    }

    return null;
  }

  /**
   * Unlock the gallery with verified invite data
   */
  function unlockGallery(inviteData, isAutoUnlock = false) {
    document.body.classList.remove('is-locked');
    gateOverlay.classList.remove('active');
    appContainer.classList.remove('hidden');

    // Update guest badges
    if (guestTierLabel) guestTierLabel.textContent = inviteData.label || 'Invited Guest';
    if (guestNameLabel) guestNameLabel.textContent = inviteData.guestName ? `— ${inviteData.guestName}` : '';

    // Notify gallery module to render items
    if (window.MediaGallery && typeof window.MediaGallery.init === 'function') {
      window.MediaGallery.init(inviteData);
    }

    if (window.showToast) {
      const welcome = inviteData.guestName && inviteData.guestName !== 'Honored Guest'
        ? `Welcome, ${inviteData.guestName}!`
        : `Welcome! Access unlocked (${inviteData.label}).`;
      window.showToast(welcome, 'success');
    }
  }

  /**
   * Lock gallery and clear credentials
   */
  function lockGallery() {
    sessionStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(REMEMBER_KEY);

    document.body.classList.add('is-locked');
    appContainer.classList.add('hidden');
    gateOverlay.classList.add('active');

    if (inviteInput) {
      inviteInput.value = '';
      inviteInput.focus();
    }
    if (errorMsg) errorMsg.textContent = '';

    if (window.showToast) {
      window.showToast('Showcase locked. Session ended.', 'info');
    }
  }

  /**
   * Handle form submit
   */
  function handleFormSubmit(e) {
    if (e) e.preventDefault();
    if (!inviteInput) return;

    const code = inviteInput.value.trim();
    if (!code) {
      showError('Please enter an invitation passcode.');
      return;
    }

    const match = findInviteMatch(code);
    if (match && !match.error) {
      clearError();
      const remember = rememberCheckbox ? rememberCheckbox.checked : true;
      saveSession(match, remember);
      unlockGallery(match);
    } else if (match && match.error) {
      showError(match.error);
      triggerShake();
    } else {
      showError('Invalid passcode. Please check your invitation.');
      triggerShake();
    }
  }

  function showError(msg) {
    if (errorMsg) errorMsg.textContent = msg;
  }

  function clearError() {
    if (errorMsg) errorMsg.textContent = '';
  }

  function triggerShake() {
    if (!gateCard) return;
    gateCard.classList.remove('shake');
    void gateCard.offsetWidth; // trigger reflow
    gateCard.classList.add('shake');
    setTimeout(() => gateCard.classList.remove('shake'), 500);
  }

  /**
   * Parse magic links (e.g. ?invite=VIP2026 or ?code=VIP2026&guest=Sarah)
   */
  function checkUrlMagicLink() {
    const params = new URLSearchParams(window.location.search);
    const magicParam = window.GALLERY_CONFIG?.features?.magicLinkParam || 'invite';

    const urlCode = params.get(magicParam) || params.get('code') || params.get('passcode');
    const guestParam = params.get('guest') || params.get('name');

    if (urlCode) {
      const match = findInviteMatch(urlCode);
      if (match && !match.error) {
        // Allow custom guest name from URL parameter
        const effectiveData = { ...match };
        if (guestParam) {
          effectiveData.guestName = decodeURIComponent(guestParam);
        }

        saveSession(effectiveData, true);

        // Clean up URL query parameters so invite code isn't exposed in address bar
        const cleanUrl = window.location.pathname + window.location.hash;
        window.history.replaceState({}, document.title, cleanUrl);

        unlockGallery(effectiveData, true);
        return true;
      }
    }
    return false;
  }

  /**
   * Initialize Auth System
   */
  function initAuth() {
    // Populate site owner name in UI
    const owner = window.GALLERY_CONFIG?.ownerName || 'Paul';
    if (gateOwnerName) gateOwnerName.textContent = owner;
    if (footerOwnerName) footerOwnerName.textContent = owner;

    // Check URL magic link first
    if (checkUrlMagicLink()) return;

    // Check existing stored session
    const existing = getActiveSession();
    if (existing) {
      unlockGallery(existing, true);
      return;
    }

    // Otherwise show Gate
    gateOverlay.classList.add('active');
    document.body.classList.add('is-locked');
    if (inviteInput) inviteInput.focus();

    // Setup event listeners
    if (gateForm) {
      gateForm.addEventListener('submit', handleFormSubmit);
    }

    if (btnLockGallery) {
      btnLockGallery.addEventListener('click', lockGallery);
    }

    // Toggle password eye
    if (togglePassBtn && inviteInput) {
      togglePassBtn.addEventListener('click', () => {
        const isPass = inviteInput.type === 'password';
        inviteInput.type = isPass ? 'text' : 'password';
        if (eyeOpen && eyeClosed) {
          eyeOpen.classList.toggle('hidden', isPass);
          eyeClosed.classList.toggle('hidden', !isPass);
        }
      });
    }

    // Demo code chips quick fill
    demoChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const code = chip.getAttribute('data-code');
        if (code && inviteInput) {
          inviteInput.value = code;
          handleFormSubmit();
        }
      });
    });
  }

  // Public Auth API
  window.GalleryAuth = {
    init: initAuth,
    unlock: unlockGallery,
    lock: lockGallery,
    getSession: getActiveSession,
    isUnlocked: () => !!getActiveSession()
  };

  // Run on DOM loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAuth);
  } else {
    initAuth();
  }

})();
