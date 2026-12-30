# FileTools — Compress Image to KB (Chrome extension)

**Compress any image to an exact size in KB, right in your browser. Your files never leave your device.**

This is the Chrome extension companion to **[filetools.duckdns.org](https://filetools.duckdns.org/)** — a free file-tools website where every tool runs 100% locally in the browser. No uploads, no sign-up, no tracking.

![The Compress Image to KB tool](docs/screenshot-compress.png)

## What it does

Online forms, job portals, marketplaces and government sites constantly reject photos that are "too large" and demand an exact limit — under 100 KB, under 200 KB, under 50 KB. This extension hits that target for you:

- **Exact-size compression** — pick a preset (50 / 100 / 200 / 500 KB) or enter a custom target (up to 10 MB). A binary search over quality finds the best-looking result that fits, and if the target still can't be reached, pixel dimensions are lowered step by step.
- **100% local** — all processing happens on your device with the Canvas API. The extension makes **zero network requests**.
- **Before/after stats and preview**, then a one-click download.
- **Right-click any image** on a web page → **“Compress this image with FileTools”** opens the full online tool in a new tab.
- Output: JPEG (WebP input stays WebP).

## Privacy

- **No data collected. At all.** No analytics, no telemetry, no accounts.
- The only permission requested is `contextMenus` — used solely for the right-click menu item. **No host permissions**, no access to your browsing.
- No remote code, no `eval` — everything is packaged in the extension, as Manifest V3 requires.

## Install

### Chrome Web Store

The extension has been submitted to the Chrome Web Store and is **currently in review**. This section will be updated with the store link once it is approved.

### Manual install (unpacked)

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome (or any Chromium browser).
3. Turn on **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the repository folder.
5. Pin the FileTools icon, click it, drop an image, pick a target size, download the result.

## The website: filetools.duckdns.org

The extension is one tool from a bigger set. **[FileTools](https://filetools.duckdns.org/)** offers **17 free tools in 11 languages**, all running entirely in your browser — files are never uploaded to a server:

- Compress Image to KB (exact target size, presets from 20 KB to 5 MB)
- Compress PDF to KB, PDF Compressor, Merge PDF, Split PDF, PDF to JPG
- Image Compressor, Bulk Image Compressor, Image Resizer, JPG to PDF
- HEIC to JPG, WebP Converter
- Passport Photo Maker and a US DV Lottery Photo Checker (official specs)
- EXIF Remover (see and strip camera/GPS metadata)
- QR Code Generator
- Image to Text (OCR)

There are also exact-size pages for common form requirements (20/50/100/200/500 KB, 1/2/5 MB) and document-photo pages for specific countries and portals.

## Repository contents

| File | Purpose |
| --- | --- |
| `manifest.json` | Manifest V3. Only permission: `contextMenus`. No host permissions. |
| `popup.html` / `popup.css` / `popup.js` | The 360 px popup compressor: drop/pick an image, presets + custom target, before/after stats, preview, download. |
| `background.js` | Service worker: adds the “Compress this image with FileTools” context-menu item. |
| `icons/` | 16/48/128 px PNG icons. |
| `make-icons.py` | Icon generator (Python + Pillow). Build helper, not part of the shipped extension. |
| `docs/` | Screenshots. |

## How the compression works

The image is drawn to a canvas and re-encoded repeatedly while a binary search narrows the quality value until the output lands just under the target size. If even the lowest sensible quality is too big, the canvas dimensions are scaled down in steps and the search repeats — the same approach as the [Compress Image to KB](https://filetools.duckdns.org/compress-image-to-kb/) web tool.

---

Built by Volodymyr Fedorov as a one-person project, in public. Try the full toolset at **[filetools.duckdns.org](https://filetools.duckdns.org/)**.
