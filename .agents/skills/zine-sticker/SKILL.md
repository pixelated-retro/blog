---
name: zine-sticker
description: >-
  Generate, cut out, sharpen, and integrate zine-style die-cut stickers matching the
  pixelated-retro blog aesthetic. Use when creating new blog stickers, diagrams,
  headings, or UI element icons, or when processing uploaded sticker images into
  clean transparent PNGs.
---

# Zine Sticker Workflow

Create and prepare die-cut stickers that match the `pixelated-retro` zine, collage, and retro-pixel aesthetic.

## Aesthetic Specification

Every generated sticker must follow these visual rules:

- **Palette**: aged cream paper (`#f5efe2`), dark navy/charcoal (`#1e293b`, `#263547`), muted sage-teal (`#5b8489`, `#8ba8a4`), dusty sky blue (`#9bc4d2`), and warm mustard-ochre (`#d4a84f`).
- **Textures**: subtle halftone dot patterns, paper creases, risograph/print grain, and crisp torn-paper edges.
- **Die-cut outline**: every sticker has a clean white die-cut paper border around the artwork.
- **Sub-styles**:
  - **Collage / Illustration** (diagrams, icons, callouts, margin art): layered torn-paper scraps, halftone shading, vintage print ink, white die-cut border.
  - **Ransom-note cutout** (headings, titles, brand text): individual tilted letter squares on alternating aged cream, dusty teal-blue, and dark charcoal paper with a white die-cut outline.
- **Generation background**: prompt `image-generator` for a solid pure black (`#000000`) background outside the white die-cut border so the cutout script never confuses the outer background with the white sticker edge.

## Procedure

1. **Generate or receive source image**
   - For new stickers, invoke `image-generator` (2-3 variants when the user wants to audit first) specifying the palette, halftone/torn-paper texture, white die-cut border, and `#000000` background.
   - Or start from a user-uploaded image.

2. **Process into a clean transparent PNG**
   Run [process-sticker.ps1](./scripts/process-sticker.ps1) in PowerShell:
   ```powershell
   .\.agents\skills\zine-sticker\scripts\process-sticker.ps1 `
     -InputPath "<source_image_path>" `
     -OutputPath "assets\stickers\<name>.png"
   ```
   For small UI icons, nav buttons, or headings (`< 60px` CSS height), pass `-MaxHeight` set to `3x` the CSS display height (e.g., `-MaxHeight 128` for `42px` nav icons, `-MaxHeight 132` for `44px` headings) so it downsamples with `HighQualityBicubic` and applies a sharpen pass:
   ```powershell
   .\.agents\skills\zine-sticker\scripts\process-sticker.ps1 `
     -InputPath "<source_image_path>" `
     -OutputPath "assets\elements\<name>.png" `
     -MaxHeight 128
   ```

3. **Verify the output**
   - Call `read_file` on the saved `.png` to confirm the outer background and bottom-right Gemini watermark are gone, the white die-cut border is intact, and no edges are clipped.

4. **Integrate into the blog**
   - **UI elements** (`nav-*`, `heading-*`, `icon-*`): save under `assets/elements/` and use crisp hard-edge shadows (`drop-shadow(1px 2px 0 rgba(0, 0, 0, 0.22)) contrast(1.05)`).
   - **In-text post stickers**: save under `assets/stickers/` inside `.sticker.post-sticker` (keeps the `4px` white frame and click-to-zoom).
   - **Margin / scrapbook / hero stickers**: save under `assets/stickers/` inside `.sticker` (transparent background, no padding, shape-hugging `drop-shadow`, `object-fit: contain` so wide stickers are never cropped).
   - Bump `css/style.css?v=N` across all HTML pages if CSS is updated.
