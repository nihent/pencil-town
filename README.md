# pencil town

A third-person 3D exploration scene set in **Monteviola**, an invented southern hillside village rendered as if drawn in coloured pencil on textured paper. Built as a single self-contained `index.html` using **Three.js 0.170** via a CDN import map—with no external models, textures, fonts, or sound files.

## Highlights

### The Look
- **Multi-target coloured-pencil shader**: Renders the lit scene with shadows and depth alongside a world-normal and flat-albedo pass, then composites the final frame in a single GLSL3 post-processing shader.
- **Surface-locked hatching**: Reconstructs world position from depth to anchor diagonal parallel pencil strokes directly onto 3D surfaces while blending octaves to maintain ~4 px screen spacing across distances.
- **Linear-light pencil layering**: Combines a warm sunlit wash, light surface colour fill, denser pressed strokes in shade, cool violet cross-hatch shadow strokes, world-space paper tooth, and soft distance-fading outlines.
- **Paper & atmosphere**: Subtle paper grain throughout, blue-grey aerial perspective into distant hills, horizontal pencil-stroke sky with paper-white clouds, a torn white paper border, and a procedural handwritten SVG corner caption that updates as you explore.

### Monteviola
- **The Square & Houses**: A 50 m paved piazza surrounded by two- and three-storey pastel houses (rose, mint, butter, lavender, peach, sky blue) with shuttered windows, flower boxes, iron balconies, striped shop awnings, terracotta gable roofs, and chimneys.
- **The Long Steps & Upper Walk**: Central octagonal stone fountain with a water jet, a north retaining wall with ten wide steps up to a cream chapel (rose window and bell tower) shaded by a large tree, plus terraced vineyard rows behind.
- **Overlook & Lanes**: West and east side lanes, a south parapet wall with a ginger cat overlooking patchwork valley fields, cypress lines, olive trees, and far blue hills, plus swaying washing lines, a lemon cart, benches, lamp posts, geraniums, and scattering pigeons.

### The Baker's Lad
- Built from primitives (straw hat with red band, white shirt, blue neckerchief, mustard trousers, bread basket on his back) with distance-driven walk/run cycles, jump leg tuck, smooth turning, step climbing, and jumpable fountain rim, benches, and south parapet wall.

## Controls

| Action | Desktop | Phone / Touch |
| --- | --- | --- |
| Start walking | Click / `Enter` / `Space` | Tap **click to walk** or canvas |
| Move | `W A S D` / Arrow keys | Bottom-left virtual thumbstick |
| Run | Hold `Shift` | Tap **run** button |
| Jump | `Space` | Tap **jump** button |
| Look around | Mouse move (Pointer Lock) or click-drag | One-finger drag on viewport |
| Zoom | Mouse wheel | Two-finger pinch |

### URL Flags
- `?thumb=1` — Hides the initial `"click to walk"` prompt for clean thumbnail captures.
- `?autostart=1` — Skips the title camera drift and enters active walking mode immediately.

## Running Locally

Because `index.html` is completely self-contained (loading Three.js `0.170.0` from jsDelivr via `<script type="importmap">`), you can serve it with any static HTTP server:

```bash
npx serve .
# or
python3 -m http.server 3000
```

Or use the included Vite development setup:

```bash
npm install
npm run dev      # starts local server on http://localhost:3000
npm run build    # outputs production bundle to dist/
```

### Tests & Type Check

Pure simulation logic (stairs elevation, horizontal collisions, jumpable platforms, walker physics, camera wall raycasting, pigeon scattering, zone captions, and phone joystick math) is unit-tested in `src/pencilTown.test.ts`:

```bash
npx --yes tsx --test src/pencilTown.test.ts
npm run lint
```

## Performance & Compatibility
- Static village geometry is merged into a single `BufferGeometry` mesh to minimize draw calls.
- Automatically caps and adapts device pixel ratio if frame times rise.
- Acquires a WebGL2 context safely with retries and falls back gracefully to a 2D coloured-pencil canvas view if WebGL2 is unavailable.
