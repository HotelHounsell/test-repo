/**
 * ============================================================================
 * CONFIG.JS - Private Media Showcase Settings
 * ============================================================================
 * Easily customize your showcase title, owner info, invite access codes,
 * and feature flags. This file is loaded first by index.html.
 */

window.GALLERY_CONFIG = {
  // Brand & Site Information
  siteTitle: "Private Showcase",
  siteSubtitle: "Curated Photography & Motion",
  ownerName: "Paul",
  welcomeMessage: "Welcome to my private collection. Please enter your invite passcode or click your invite link.",
  footerCopyright: "2026 Paul. All rights reserved.",

  // Access Tiers & Invitation Passcodes
  // Guests can enter these codes manually or arrive via a magic link (e.g. ?invite=VIP2026)
  invites: [
    {
      code: "VIP2026",
      label: "VIP All-Access",
      guestName: "Honored Guest",
      description: "Full access to all photos, motion reels, high-res downloads and collections.",
      canDownload: true,
      expires: "2027-12-31"
    },
    {
      code: "FAMILY",
      label: "Family & Close Friends",
      guestName: "Family & Friends",
      description: "Private family moments, celebrations and studio portraits.",
      canDownload: true,
      expires: null
    },
    {
      code: "PREVIEW",
      label: "Client Reviewer",
      guestName: "Review Partner",
      description: "Curated preview selection for project assessment and feedback.",
      canDownload: false,
      expires: null
    }
  ],

  // Feature Options
  features: {
    enableDownloads: true,         // Allows high-res image & video downloads
    enableFavorites: true,         // Allows visitors to heart and save favorites in browser
    enableSlideshow: true,         // Automated cinematic slideshow with progress indicator
    slideshowIntervalSec: 5,       // Duration per slide in seconds
    enableSearch: true,            // Real-time title, location & tag search
    enableZoom: true,              // Pan & zoom controls in lightbox
    defaultTheme: "dark",          // "dark" or "light"
    rememberSessionDays: 30,       // Days to keep device remembered when checked
    magicLinkParam: "invite"       // Query parameter name (e.g. ?invite=CODE)
  }
};
