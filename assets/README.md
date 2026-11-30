# Assets Directory Guide

You can store your own personal photos and videos directly in this folder or reference external cloud / CDN links.

## Suggested Structure

```
assets/
├── media/
│   ├── photos/
│   │   ├── photo-01.jpg
│   │   ├── photo-02.jpg
│   │   └── ...
│   ├── videos/
│   │   ├── reel-01.mp4
│   │   ├── clip-02.webm
│   │   └── ...
│   └── thumbnails/
│       ├── photo-01-thumb.jpg
│       └── reel-01-thumb.jpg
└── icons/
    └── favicon.svg
```

## Adding Your Media to the Showcase

Open `js/media-data.js` and add your media item to the array:

```javascript
{
  id: 13,
  type: "photo", // or "video"
  title: "My Vacation in Bali",
  description: "Sunset over Uluwatu temple cliffs.",
  album: "Travel & Nature",
  src: "assets/media/photos/bali-sunset.jpg", // path relative to index.html
  thumb: "assets/media/photos/bali-sunset.jpg",
  date: "2026-11-20",
  location: "Bali, Indonesia",
  resolution: "6000 × 4000",
  camera: "Sony A7 IV • 24-70mm",
  tags: ["Bali", "Sunset", "Ocean"]
}
```

### Video Support:
- Format: `.mp4` (H.264 or H.265 / AAC) or `.webm` (VP9 / AV1)
- Tip: For best streaming performance, optimize video files for web using HandBrake or ffmpeg (`ffmpeg -i input.mov -vcodec libx264 -crf 22 -preset fast -pix_fmt yuv420p output.mp4`).
