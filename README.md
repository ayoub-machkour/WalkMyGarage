# WalkMyGarage

Draw a floor plan in 2D and watch an accurate 3D model update live beside it.

## Features

- **Split view:** live 3D on the left, 2D editor on the right (drag the divider).
- **Exact dimensions, AutoCAD style:** type a length while drawing (`4.5`, or `4.5<90`
  for length and angle), or double-click any dimension to change it. Connected walls
  stretch so square corners stay square, and doors and windows keep their place.
- **Smart walls:** snapping to corners, walls, 15° angles and the grid; crossings and
  T-junctions become shared corners; rooms are detected with their net floor area.
- **Doors and windows** with swing arcs in 2D, frames, leaves and glazing in 3D.
- **Cornice:** exterior roofline cornice and interior crown molding (ogee, cove,
  stepped or flat) with adjustable height, projection and colour.
- **Plan underlay:** load a scan or photo of a plan, set its opacity and calibrate its
  scale by clicking two points of known distance, then trace over it.
- **Undo/redo, auto-save** in the browser, JSON save/open, PNG export of both views.

## Shortcuts

| Key | Action |
| --- | --- |
| V / W / D / N | Select / Wall / Door / Window tool |
| Enter | Place a typed length while drawing |
| Esc, double-click, right-click | Stop drawing |
| Shift | Hold to disable snapping |
| Space + drag, middle drag | Pan; wheel zooms |
| F | Fit plan |
| Delete | Delete selected wall or opening |
| Ctrl+Z / Ctrl+Y | Undo / Redo |

## Development

```bash
npm install
npm run dev        # start the app
npm test           # unit tests (Vitest)
npm run test:e2e   # browser tests (Playwright)
npm run build      # type-check and production build
```

## Structure

| Folder | Responsibility |
| --- | --- |
| `src/model` | Plan data types and pure edit commands (walls, openings, stretch, files) |
| `src/geometry` | Pure geometry: footprints, rooms, offsets, cornice sweep, snapping |
| `src/store` | App state, undo/redo history, browser persistence |
| `src/editor2d` | SVG plan editor, tools and layers |
| `src/view3d` | Three.js scene built from the plan |
| `src/ui` | Layout, toolbar and property panels |

All lengths are in metres.
