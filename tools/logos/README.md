# Service logos

The 3D pictures in `public/logos` are our own models, rendered from code.

- `logos.js`: one model per category (`logo-*`) and service (`svc-*`), plus the category colours.
- `engine.js`: the renderer (WebGL). `await renderLogo('svc-elec-motor', 512, 3)` returns a canvas.

To change one: load both files in a browser page, render it, and save it as `public/logos/<name>.webp` (512 × 512).
