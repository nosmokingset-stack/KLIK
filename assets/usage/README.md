# Approved KLIK usage media

The user supplied and approved the photograph and video, and explicitly confirmed on 2026-11-30 that the depicted woman's consent covers public publication of both files on the KLIK website and its public asset storage.

- `klik-woman-1666.webp`, `klik-woman-800.webp`: ordinary WebP compression of the supplied PNG; no generative edits, retouching, cropping, or changes to the device. Original ratio: 1666 × 944.
- `klik-in-use.mp4`: original 16.31-second documentary video, H.264/AAC, original 720 × 1280 frame, original sound; CRF 22 / slow, AAC 128 kbps, faststart, no embedded original metadata. Size reduced from 6,965,215 to 5,041,475 bytes. SSIM by corresponding decoded frame: 0.990381. Timestamps are preserved; the frame-index comparison avoids unequal stream timebases affecting this metric.
- `klik-video-poster.webp`: ordinary compression of the actual frame at 6 seconds, without generative editing. The play button is HTML, not part of the documentary frame.

The page uses a native HTML5 player with controls, inline playback and `preload="none"`. Playback starts only through a user gesture. The photo is responsive and lazy loaded.

- `klik-two-buttons.webp`: user-supplied 466 × 792 photograph. Conservative median denoising, gamma/brightness and saturation adjustment, light sharpening, WebP quality 92 (38,246 bytes). No generative editing, resizing, cropping, geometric changes or object replacement.

The expandable gallery is defined in `gallery.config.json`: type, full source, optional preview, original dimensions and Ukrainian/Russian description and alternative text. `build.cjs` embeds it without an extra configuration request. Add an item to this array and rebuild; the same CSS supports more slides. Photos use native lazy loading; video files are assigned only after a play gesture.

The gallery automatically groups photos by their configured width/height into landscape and portrait rows, followed by a separate video row. Each row has independent scroll/navigation; singleton rows omit navigation controls. Frames use the item’s native aspect ratio. No separate row headings are rendered.
