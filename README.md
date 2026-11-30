# Private Media Showcase (Images & Videos)

A modern, cinematic, invite-only web showcase designed for photographers, videographers, and creators to present photos and high-definition video reels to invited guests. 

Pre-configured for hosting on **GitHub Pages** with zero build tools or dependencies required.

---

## Features

- 🔐 **Invite Passcode Gate & Magic Links**:
  - Secure entry screen requiring an invitation passcode to unlock.
  - **Magic Links** (e.g. `https://yourname.github.io/gallery/?invite=VIP2026&guest=Sarah`): Automatically verifies and unlocks the gallery in one click with a personalized guest greeting.
  - Address bar query scrubbing (`history.replaceState`) ensures the passcode is not left visible in the guest's browser URL bar.
  - "Remember on this device" persistent access so invited guests don't have to re-enter their code every time.
  - Instant "Lock Showcase" button in the navigation bar to clear credentials.

- 🎬 **Cinematic Media Presentation**:
  - **Photos**: High-resolution image view with interactive zoom-in, 1:1 view, and drag/pan.
  - **Videos**: Built-in responsive HTML5 video player supporting 4K UHD, slow-motion reels, duration pills, and hover hints.
  - **Dual Layout**: Switch between dynamic Masonry layout and uniform square grid in one click.

- 🗂️ **Collections, Filtering & Live Search**:
  - Filter by media type: **All**, **Photos**, **Videos**, and **Favorites**.
  - Dynamic album/collection filter chips (e.g., *Travel & Nature*, *Portraits & Studio*, *Cinematic Reels*, *Urban & Design*).
  - Instant real-time search across titles, descriptions, locations, camera gear, and tags.
  - Sorting: *Newest first*, *Oldest first*, *Title A–Z*, *Title Z–A*.

- 📽️ **Cinematic Slideshow & Lightbox**:
  - Fullscreen lightbox with keyboard controls (Arrow keys, `Space` for video play/pause, `Esc` to close, `F` for favorites, `I` for metadata drawer, `S` for slideshow).
  - Mobile touch swipe navigation (swipe left/right).
  - Auto-advancing slideshow mode with a real-time progress bar.

- 📋 **Built-in Invite Generator for the Host**:
  - Click **"Invite Links"** in the top navigation bar to generate personalized magic links and ready-to-send messages for WhatsApp, iMessage, or email.

- 🎨 **Dark / Light Mode**:
  - Ambient glowing dark theme optimized for photography and video viewing, with instant toggle to light mode.

---

## Project Structure

```
private-media-gallery/
├── index.html                  # Main application & invite lock screen
├── README.md                   # Setup and deployment documentation
├── css/
│   ├── main.css                # Typography, CSS variables, dark/light themes, toasts
│   ├── gate.css                # Glassmorphic passcode lock screen
│   ├── gallery.css             # Header, hero stats, filters, search, media grid
│   └── lightbox.css            # Fullscreen lightbox, video stage, zoom, metadata drawer
├── js/
│   ├── config.js               # Site title, owner, invite passcodes, features
│   ├── media-data.js           # Catalog of photos and videos (titles, URLs, tags)
│   ├── auth.js                 # Passcode validator, magic link parser, session store
│   ├── gallery.js              # Media rendering, live search, filters, favorites
│   ├── lightbox.js             # Fullscreen viewer, image zoom, video player, slideshow
│   └── admin-invites.js        # Host tool to generate guest invite URLs
├── assets/
│   ├── media/                  # Local photos and videos
│   └── README.md               # Asset optimization guide
└── .github/
    └── workflows/
        └── deploy.yml          # Automated GitHub Pages deployment workflow
```

---

## Quick Start (Local Preview)

Because this website uses vanilla HTML5, CSS3, and modern JavaScript:
1. Double-click `index.html` to open it directly in your web browser.
2. Enter one of the pre-configured demo passcodes:
   - `VIP2026` — VIP All-Access (Photos + Videos + Downloads)
   - `FAMILY` — Family & Friends
   - `PREVIEW` — Client Reviewer (Preview mode, downloads disabled)
3. You can also test magic links by opening:
   `index.html?invite=VIP2026&guest=Alex`

---

## How to Host on GitHub Pages (Step-by-Step)

### Option 1: 1-Click Deployment via GitHub Web Interface (Easiest)

1. **Create a GitHub Repository**:
   - Go to [GitHub.com](https://github.com) and click **New Repository**.
   - Name it (for example: `private-showcase` or `media-gallery`).
   - Choose **Public** (or **Private** if you have GitHub Pro/Enterprise with Private Pages).
   - Click **Create repository**.

2. **Upload Your Files**:
   - Click **Add file** > **Upload files**.
   - Drag and drop all files and folders from `private-media-gallery/` (including `index.html`, `css/`, `js/`, `assets/`, etc.).
   - Click **Commit changes**.

3. **Enable GitHub Pages**:
   - In your repository, click **Settings** (top tab).
   - In the left sidebar, click **Pages** (under "Code and automation").
   - Under **Build and deployment > Source**, select **Deploy from a branch**.
   - Choose Branch: **`main`** (or `master`), Folder: **`/ (root)`**.
   - Click **Save**.

4. **Your Website is Live!**:
   - Within 1–2 minutes, GitHub will display your live URL:
     `https://<your-username>.github.io/<repository-name>/`

---

### Option 2: Deploy with Git & GitHub Actions (Automated)

This repository includes `.github/workflows/deploy.yml` which deploys updates automatically whenever you push to `main`.

```bash
cd private-media-gallery
git init
git add .
git commit -m "Initial commit: Private media showcase"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

Then in GitHub:
- Go to **Settings > Pages**.
- Under **Build and deployment > Source**, select **GitHub Actions**.
- Your site will deploy automatically on every push!

---

## Managing Invited Guests & Passcodes

Open `js/config.js` to change or add invitation passcodes:

```javascript
window.GALLERY_CONFIG = {
  siteTitle: "Paul's Visual Archive",
  ownerName: "Paul",
  
  invites: [
    {
      code: "VIP2026",                 // Passcode guest enters
      label: "VIP All-Access",         // Tier badge shown in header
      guestName: "Honored Guest",       // Default greeting
      canDownload: true,               // Enable or disable downloads
      expires: "2027-12-31"            // Expiration date (or null)
    },
    {
      code: "FAMILY",
      label: "Family & Close Friends",
      guestName: "Family",
      canDownload: true,
      expires: null
    },
    {
      code: "CLIENT-PREVIEW",
      label: "Client Review",
      guestName: "Reviewer",
      canDownload: false,
      expires: "2026-12-01"
    }
  ]
};
```

### Generating Personalized Magic Links

You don't have to ask your guests to remember passcodes!
1. Open your live gallery in your browser and unlock it.
2. Click **"Invite Links"** in the top navigation bar.
3. Select the access tier (e.g. `VIP2026`).
4. Type your guest's name (e.g. `Sarah & Michael`).
5. Click **"Copy Link"** or **"Copy Message"**.
6. Send the link:
   `https://<your-username>.github.io/<repo>/?invite=VIP2026&guest=Sarah+%26+Michael`
7. When Sarah clicks it, the gallery automatically unlocks and greets her by name!

---

## Adding Your Own Images & Videos

All items are defined in `js/media-data.js`. You can reference either:
1. Files placed inside the repository's `assets/media/` folder.
2. External cloud URLs (Cloudinary, AWS S3, Google Cloud Storage, Dropbox direct links, Unsplash, Vimeo/YouTube direct MP4s).

### Example Photo Entry:

```javascript
{
  id: 13,
  type: "photo",
  title: "Sunset Over Coastal Bluffs",
  description: "35mm film capture during sunset over the Pacific cliffs.",
  album: "Travel & Nature",
  src: "assets/media/photos/sunset-bluffs.jpg",
  thumb: "assets/media/photos/sunset-bluffs.jpg",
  date: "2026-11-20",
  location: "Big Sur, California",
  resolution: "6000 × 4000 • 24 MP",
  camera: "Leica M11 • Summicron 35mm f/2",
  tags: ["Sunset", "Coast", "Film", "Golden Hour"]
}
```

### Example Video Entry:

```javascript
{
  id: 14,
  type: "video",
  title: "Cinematic Highlight Reel",
  description: "Aerial drone and gimbal motion highlights from the summer trip.",
  album: "Cinematic Reels",
  src: "assets/media/videos/summer-highlight.mp4",
  thumb: "assets/media/photos/summer-highlight-thumb.jpg",
  duration: "1:24",
  date: "2026-09-15",
  location: "Iceland",
  resolution: "4K UHD • 60 FPS",
  camera: "DJI Mavic 3 Pro • Hasselblad L2D-20c",
  tags: ["Iceland", "Drone", "4K", "Aerial", "Cinematic"]
}
```

---

## Privacy & Security Notes for GitHub Pages

- **Free Public Repositories**: On standard free GitHub accounts, files in public repositories are publicly hosted. The passcode gate prevents casual visitors, search engines (via `robots: noindex, nofollow`), and unauthorized viewers from browsing the gallery UI.
- **GitHub Pro / Enterprise Private Pages**: If you have GitHub Pro, Team, or Enterprise, you can make the repository **Private** and enable GitHub Pages Access Control so only authenticated invited collaborators or organization members can access the domain.
- **Direct Link Protection**: Media file URLs are loaded client-side only after passcode authentication has succeeded.

---

## License

Built for personal and commercial showcase presentations. Customize and adapt freely!
