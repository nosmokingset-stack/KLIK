# Approved KLIK usage media

The user supplied and approved the photograph and video, and explicitly confirmed on 2026-11-30 that the depicted woman's consent covers public publication of both files on the KLIK website and its public asset storage.

- `klik-woman-1666.webp`, `klik-woman-800.webp`: ordinary WebP compression of the supplied PNG; no generative edits, retouching, cropping, or changes to the device. Original ratio: 1666 × 944.
- `klik-in-use.mp4`: original 16.31-second documentary video, H.264/AAC, original 720 × 1280 frame, original sound; CRF 22 / slow, AAC 128 kbps, faststart, no embedded original metadata. Size reduced from 6,965,215 to 5,041,475 bytes. SSIM by corresponding decoded frame: 0.990381. Timestamps are preserved; the frame-index comparison avoids unequal stream timebases affecting this metric.
- `klik-video-poster.webp`: ordinary compression of the actual frame at 4.5 seconds, without generative editing. The play button is HTML, not part of the documentary frame.

The page uses a native HTML5 player with controls, inline playback and `preload="none"`. Playback starts only through a user gesture. The photo is responsive and lazy loaded.
