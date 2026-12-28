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
- **Objects library:** drag and drop furniture, café equipment (café counter, back bar,
  pastry vitrine, glass display case, drinks fridge, espresso machine...), lighting and
  structure. Click any object in 2D or 3D to move, rotate, resize, duplicate or delete it.
- **Realistic 3D models:** chairs, bistro chairs, bar stools, armchair, sofa, tables,
  plants, chandeliers, CCTV cameras, a glass-front cabinet (vitrine) and a fluted
  sideboard use photo-scanned CC0 models from
  [Poly Haven](https://polyhaven.com) (credits in `public/models/CREDITS.md`). The toilet,
  washbasin, urinal, kitchen fridge, wall TV, commercial espresso machine and pastry vitrine
  are CC Attribution models from
  [Sketchfab](https://sketchfab.com) (credits in `public/models/CREDITS-SKETCHFAB.md`). They fit the
  size you give the object; the **Realistic** button in the 3D view switches back to the
  lighter built-in models.
- **Exact object placement:** a selected object shows its distance to the nearest wall
  on each side; double-click a distance (or use the panel) to type the exact value.
  While dragging, smart guides align it with other objects and wall faces.
- **Bathroom:** toilet with cistern, pedestal washbasin with tap, urinal, mirror and
  hand dryer, in their own library group.
- **Garage doors:** motorised roller shutters with glass or door infill behind them.
- **Doors:** choose whether a door opens inside or outside, its hinge side and how far
  it stands open in 3D. Selected doors, windows and garage doors are outlined in 3D.
- **Materials for everything:** pick a material and colour for any wall (or all walls),
  door, window, garage door, column or piece of furniture: paint, plaster, concrete,
  brick, stone, marble, terrazzo, zellige, terracotta, oak, walnut, clear or frosted glass
  (drawn see-through), mirror, steel, black metal, aluminium, brass, fabric or leather.
  Fourteen floor finishes per room, including five zellige styles (eight-point stars,
  green and white diamonds, green bejmat herringbone, Fès blue mosaic, red and indigo
  squares); click a floor in 3D to change it.
- **Block tool (B):** draw a rectangle like a sketch (click two corners or type 3x0.8),
  then type its height to extrude it into a solid: counters, podiums, built-in benches.
  Give it any material like any other object.
- **Tables and chairs, automatically:** pick a set (square for 4 or 2, round with 4
  bistro chairs, bistro for 2), how many (or 0 to fill) and the walkway width (0.90 m by
  default). Select a room and press **Fill this room**, or press **T** and draw any area,
  such as a terrace, to lay the sets out in a neat grid. Every chair faces its table, and
  sets keep clear of walls, columns and anything already placed.
- **TV view:** shows each screen's viewing zone (up to six screen widths away, 60° either
  side) and marks every seat green if it can watch a screen, red if not. Walls block the
  view; doors, windows, a raised shutter and clear glass do not. Use **TV on stand** for
  the patio tables.
- **Camera views:** Overview, Top, Front (façade), Inside (eye level at the entrance) and
  Focus (close-up on the selection); the camera glides between them.
- **Walk:** the **Walk** button puts you at eye level (1.6 m) on the terrace, just outside the front garage door
  (on the free spot with the most room, never wedged between tables), facing the building (or in the middle of the biggest room when there is no garage door). W A S D (or Z Q S D on an AZERTY keyboard) or the arrows move and turn,
  dragging looks around, Shift runs, Esc or **Exit walk** leaves. Walls and furniture stop
  you (you slide along them), doors let you through, windows do not, and TVs and mirrors
  on the wall are walked under. Your position and view cone show on the 2D plan. On a touch
  screen use the on-screen pad.
- **Tour:** the **Tour** button plays an automatic walk-through, like a presentation. The
  camera comes in through the front door, finds its own way around furniture and through
  the doors to every room it can reach, turns all the way round in each room (several stops
  along a long hall) and shows the room name. Play or pause with Space, replay, drag the
  progress bar, speed it up to 4x, Esc to leave.
  The pace is slow and smooth on purpose (about half a metre per second, long unhurried
  turns), like a property video.
- **Crop:** double-click an object (or use **Crop with handles** in its panel) and drag an
  edge handle inward to cut that side away, for example half of a corner counter. Amounts
  can also be typed. The cut part disappears from 3D, the plan, walking and measuring.
- **Sink cut (like an extrude cut):** put a sink, washbasin or compact sink on a custom
  block and the editor asks whether to cut a hole for it. The block gets a through hole the
  exact shape of the sink, in 3D and on the plan. It can also be switched on or off with the
  checkbox in the sink's panel, so you can design a counter around its sink.
- **Above floor:** set a wall's height (say 2 m), then lift it with Above floor. The whole
  wall moves up and keeps its height, so you can leave a walkway under it without a door.
- **Graphics processor:** the dropdown next to Roof and Cutaway chooses which GPU draws the
  3D view (Fastest uses the dedicated one, the default). A web page can only hint to the
  browser, so the name of the chip really in use is shown under it. If it still says Intel on
  a laptop with an NVIDIA card, open Windows Settings, System, Display, Graphics, add Chrome,
  choose High performance and restart Chrome. `chrome://gpu` also lists what Chrome uses.
- **Photo textures:** black slate tiles, two terrazzos, poplar bark, ash planks, oak veneer, white ceramic tiles, stone bricks, brushed steel and gold paint have real photo maps
  (colour, normal, roughness) in `public/textures/<name>/`. Pick them as a material or, for
  slate and terrazzo, as a room floor. The full-size downloads are kept in `assets-src/`
  (git-ignored). To add a set, resize it to 1024 px as `color.jpg`, `normal.jpg` and
  `roughness.jpg`, then add it to `PHOTOS` in `src/view3d/materials/photo.ts`.
- **People and lighting:** the library has a People group (seated guest, waiter with a
  tray, barista, kitchen hand; the three staff are real 3D characters from Sketchfab, the
  three seated guests are real Mixamo-style characters whose pose is frozen from their animation; a simple built-in seated figure is also there) and a Lighting group (recessed spot, wall light, coffered
  illuminated ceiling). Pendants, spots and wall lights really light the room from the
  nearest lamps. The ceiling shows in the walk, the tour and when the Roof is on. To add
  them to a copy of your plan without touching the structure:
  `npx tsx scripts/staff-plan.ts plan.json plan-staffed.json`, then Open the copy.
- **Grid and loose openings:** the drawing grid is 1 cm (change it in the plan settings; plans saved with the old 10 cm grid move to 1 cm). With the Door, Window or Garage door tool, click where there is no wall and the opening brings its own short wall (15 cm each side, running west to east); move or rotate that wall afterwards like any other.
- **Upper floors:** in the plan settings, "Upper floors (the real building)" stands three residential floors on the garage, like the real Moroccan facade: three bays on the street side (the wall with the garage doors, the middle bay a little forward), sliding-frame windows behind iron bars, a shuttered window with a grille in the middle, a parapet with five ventilation slots per bay, small shuttered windows on a left wall that steps in towards the rear (an optional dark plinth and weathered band at the foot of the ground-floor west walls is a checkbox, off by default) and no windows on the right. Ticking the box leaves the Cutaway view, which would hide them. Photos of the real stucco and windows are used when `public/textures/facade/{stucco,window-big,window-shutter}.jpg` exist; those files and the original photos are kept out of git, so without them the facade is drawn in plain colours.
- **Wall finishes:** a wall has a finish for its outside and another for its inside (material or colour each). The house stucco of the real building is in the material list (Paint & masonry) to use on any wall.
- **Upper floors, details:** the front overhang past the garage and the step between the three front bays (they step forward like stairs, the left one furthest), the space above the top windows, and the size of each kind of window (big, shuttered, left side, stairwell) are set in the plan settings, or by clicking a window in 3D. The left side has the 16 windows of the real building (4 small per floor and 4 on the stairs, with a set-back stairwell tower). The **Upper floors** button next to Cutaway shows or hides them.
- **Building base:** in the plan settings, "Building base (ground slab)" puts the whole shop
  on a slab. Set its thickness and how far it extends past the walls on the left, right, top
  and bottom, and its colour. Its top is the floor level.
- **Garage door head:** each garage door has a **Roller box** checkbox; untick it to remove
  the box above the opening.
- **Stairs steps:** select stairs and use **+ Step** / **- Step** (or type the number of
  steps, 2 to 60). Each step keeps its size, so the height and depth grow by whole steps;
  **Step height** and **Step depth** resize every step.
- **Clear dimensions:** a selected item shows its width and depth as dimension lines on the
  plan. Double-click a figure to type a new size, or use the Size group in the panel.
- **Furnish a drawn plan:** `npm run furnish -- plan.json plan-furnished.json`
  fills your own drawing as a café (kitchen line and counter at the back, tables, TVs, AC
  units, cameras, glass shop front on a stone base, patio with tables and a tree). The
  original file is never changed; open the result with **Open...**.
- **Base / podium:** the **Base / podium** item (Structure) is a raised floor you size
  freely (width, depth, height). Anything standing on it, such as a sofa or a table, rises
  to its top and follows when you change its height. Wall items (TVs, AC, cameras) stay put.
- **Select many, duplicate:** Shift-click adds to the selection, Shift-drag on empty space
  picks everything in a rectangle, Ctrl+A selects every object. **Duplicate all** or Ctrl+D
  copies the whole selection; arrows nudge it 1 cm (Shift: 10 cm), Delete removes it.
- **Wall relations (like SolidWorks):** Shift-click a second wall and a pop-up offers
  **Parallel**, **Perpendicular**, **Equal length** and **Collinear**, with the angle between
  the two. The second wall is changed to fit the first, and the first never moves.
- **Fixed walls:** tick **Fixed** on a wall (a padlock shows on the plan) and it can never be
  moved, resized or deleted. Relations change the other wall instead.
- **Which side grows:** before typing a width, depth or height, choose Left / Both / Right,
  Back / Both / Front, or Down / Both / Up, so a block grows only on the side you want.
- **Measure tool (M):** click two things (objects, walls, doors, corners): the plan draws
  the shortest line between them and shows the closest distance, the centre-to-centre
  distance and the across / down parts.
- **Raised walls (passage without a door):** a wall has **Above floor**: its top stays at
  the wall height and the bottom lifts off the floor, so a wall above 1.8 m leaves an open
  passage you can walk under. It is drawn dashed on the plan.
- **Cutaway view:** the **Cutaway** button cuts walls at 1.2 m to look into the rooms.
- **Measurements:** in any number field, Arrow Up / Down change the value by 1 cm
  (10 cm with Shift) and apply it at once.
- **Undo/redo, auto-save** in the browser, JSON save/open, PNG export of both views.

## Colour scheme

`npx tsx scripts/design-plan.ts plan.json plan-designed.json` writes a designed copy of a plan (the source is never touched): sand plaster on the inside of the walls, cream marble tables, emerald chairs, terracotta bistro chairs, saffron armchairs, the sofa as one U, and a coffee grinder, blender and Moroccan teapot on the counter. Nothing that already stands in the plan moves. The palette lives in `src/design/designPlan.ts`.

## Sharing a view-only copy (phones included)

```bash
npm run share -- plan.json --name "My plan"   # builds ./share: the 3D view of that one plan, no editor (--name sets the title shown)
npm run share:serve          # same Wi-Fi: open the printed Network address on a phone
```

The `share` folder is a plain static site: upload it to any web host (GitHub Pages, Netlify,
Vercel, your own server) and send the link. Visitors can look around, zoom, switch between the Overview, Top and Front views and show or hide
the Upper floors. There is no Walk, Tour, Inside, Focus, Roof, Cutaway, GPU choice or editor. Only the plan file you
name is included, cleaned (validated, unknown fields and any underlay photo removed). It must be served over http(s): opening `index.html` straight from a folder
does not work in browsers.

## Shortcuts

| Key | Action |
| --- | --- |
| V / R / W / B / T | Select / Room / Wall / Block / Tables tool |
| D / N / G | Door / Window / Garage door tool |
| Enter | Place a typed length while drawing |
| Esc, double-click, right-click | Stop drawing |
| Shift + click | Add a wall or object to the selection (or remove it), in 2D or 3D |
| Shift (while dragging) | Disable snapping |
| Space + drag, middle drag | Pan; wheel zooms |
| F | Fit plan |
| Q / E | Rotate the selected object by 15° |
| Arrows (Shift for 10 cm) | Nudge the selected object, wall or door 1 cm (a door slides along its wall; works after clicking a panel checkbox too) |
| Ctrl+D | Duplicate the selected object |
| Shift while dragging | Move freely without guides or grid |
| Delete | Delete the selected object, wall or opening |
| Ctrl+Z / Ctrl+Y | Undo / Redo |

## Development

```bash
npm install
npm run dev        # start the app
npm test           # unit tests (Vitest)
npx playwright install chromium   # once, before the browser tests
npm run test:e2e   # browser tests (Playwright)
npm run furnish -- plan.json plan-furnished.json   # furnish your own drawing
npm run build      # type-check and production build
npm run models     # re-download and optimise the realistic models (or: npm run models -- sofa)
npm run models:sketchfab  # same for the Sketchfab models (needs SKETCHFAB_TOKEN in .env)
```

### Reinstalling `node_modules`

Reinstalling is safe. To start clean:

1. Stop `npm run dev` and anything else using the project (running programs lock files on
   Windows).
2. Run `npm ci`. It deletes `node_modules` itself and installs exactly what
   `package-lock.json` lists. (If you delete the folder by hand, wait until the delete has
   finished first.)
3. Let it finish without pressing Ctrl+C, and never run two installs at the same time.

A plain `npm install` only checks that each package folder exists, not what is inside, so it
will not repair a damaged folder. If you see `Cannot find module ... dist/index.mjs`, the
folder is half-installed: delete `node_modules` and run `npm ci`.

The Sketchfab script needs a free Sketchfab account: put its API token (Settings, Password &
API) in a `.env` file as `SKETCHFAB_TOKEN=...`. `.env` is git-ignored, so the token is never
committed. Only CC Attribution and CC0 models are accepted.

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
