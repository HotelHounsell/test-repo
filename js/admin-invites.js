/**
 * ============================================================================
 * ADMIN-INVITES.JS - Magic Link & Invitation Message Generator for the Host
 * ============================================================================
 */

(function () {
  'use strict';

  // DOM Elements
  const btnOpenModal = document.getElementById('btn-open-invite-generator');
  const btnCloseModal = document.getElementById('btn-close-invite-modal');
  const modal = document.getElementById('invite-generator-modal');
  const tierSelect = document.getElementById('invite-tier-select');
  const guestNameInput = document.getElementById('invite-guest-name-input');
  const urlOutput = document.getElementById('generated-url-output');
  const btnCopyUrl = document.getElementById('btn-copy-generated-url');
  const msgTemplate = document.getElementById('invite-message-template');
  const btnCopyMsg = document.getElementById('btn-copy-invite-msg');

  function openModal() {
    if (!modal) return;
    populateTiers();
    updateGeneratedUrl();
    modal.classList.remove('hidden');
    document.body.classList.add('is-locked');
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.add('hidden');
    document.body.classList.remove('is-locked');
  }

  function populateTiers() {
    if (!tierSelect) return;
    tierSelect.innerHTML = '';

    const invites = window.GALLERY_CONFIG?.invites || [];
    invites.forEach((inv) => {
      const option = document.createElement('option');
      option.value = inv.code;
      option.textContent = `${inv.code} — ${inv.label} (${inv.canDownload ? 'Full Access + Downloads' : 'Preview Only'})`;
      tierSelect.appendChild(option);
    });
  }

  function updateGeneratedUrl() {
    if (!urlOutput) return;

    const code = tierSelect ? tierSelect.value : 'VIP2026';
    const guestName = guestNameInput ? guestNameInput.value.trim() : '';

    // Build base URL
    const baseUrl = window.location.origin + window.location.pathname;
    const magicParam = window.GALLERY_CONFIG?.features?.magicLinkParam || 'invite';

    const url = new URL(baseUrl);
    url.searchParams.set(magicParam, code);

    if (guestName) {
      url.searchParams.set('guest', guestName);
    }

    const fullUrl = url.toString();
    urlOutput.value = fullUrl;

    // Update message template
    if (msgTemplate) {
      const greeting = guestName ? `Hey ${guestName}` : 'Hi there';
      const owner = window.GALLERY_CONFIG?.ownerName || 'Paul';
      msgTemplate.textContent = `"${greeting}, here is your private link to view my latest photo & video showcase: ${fullUrl} — enjoy!" — ${owner}`;
    }
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (window.showToast) window.showToast(successMsg, 'success');
      }).catch(() => {
        fallbackCopy(text, successMsg);
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    prompt('Copy this link:', text);
    if (window.showToast) window.showToast(successMsg, 'success');
  }

  function init() {
    if (btnOpenModal) btnOpenModal.addEventListener('click', openModal);
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }

    if (tierSelect) tierSelect.addEventListener('change', updateGeneratedUrl);
    if (guestNameInput) guestNameInput.addEventListener('input', updateGeneratedUrl);

    if (btnCopyUrl && urlOutput) {
      btnCopyUrl.addEventListener('click', () => {
        copyToClipboard(urlOutput.value, 'Magic invite link copied to clipboard!');
      });
    }

    if (btnCopyMsg && msgTemplate) {
      btnCopyMsg.addEventListener('click', () => {
        const cleanText = msgTemplate.textContent.replace(/^"|"$/g, '').trim();
        copyToClipboard(cleanText, 'Invitation message copied!');
      });
    }
  }

  // Run on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
