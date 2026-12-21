# JavaScript Animation — Real-Time 3D Christmas Tree

A genuine real-time WebGL Christmas tree that grows, decorates itself and
lights up in the browser. No video, GIF or static image — everything is
procedural geometry rendered live with Three.js.

## Run it

Serve the folder with any static server (ES modules need http, not file://):

```bash
npx serve .
# or
python3 -m http.server 8080
```

Then open the printed URL. It also deploys as-is to GitHub Pages / Netlify /
Vercel (static root, no build step).

## The sequence

1. **A quiet winter night** — a small pine cluster rests on an illuminated
   circular snowy floor under a dark teal sky with stars and falling snow.
2. **Growth** — 15 layered tiers of drooping branches, each dressed with
   instanced pine needles, grow bottom-to-top into a conical tree.
3. **Decorations** — red and gold PBR ornaments pop in across the branches,
   then warm fairy lights spiral 6.5 turns up the tree and switch on.
4. **The golden star** — an extruded five-pointed star descends onto the
   top, glowing with sparkles and its own point light.
5. **Finale** — gentle camera orbit, twinkling lights, falling snow, soft
   shadows and a warm floor halo. **Replay animation** restarts it all.

## Tech

- Three.js 0.160 (CDN ES modules + importmap), WebGL, ACES tone mapping,
  PCF soft shadows, exponential fog
- GSAP 3.12 timeline for the staged formation
- Instancing throughout (needles, branches, ornaments) and additive sprite
  glow instead of post-processing bloom — smooth on phones
- Particle snow + starfield, responsive FOV for portrait screens,
  `prefers-reduced-motion` respected (faster timeline, no camera orbit)
- Below the scene: a dark code-editor panel with line numbers and
  syntax-highlighted JavaScript showing the actual animation logic

## Files

- `index.html` — page, heading, stage, code-editor section
- `styles.css` — dark teal cinematic theme, responsive layout
- `main.js` — the full Three.js scene + GSAP timeline
