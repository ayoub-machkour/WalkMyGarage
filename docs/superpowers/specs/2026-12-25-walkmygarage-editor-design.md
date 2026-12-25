# WalkMyGarage — Plan editor with live 3D (Phase 1)

## Intent
A free, more capable alternative to WalkMyPlan: draw a 2D floor plan and see an
accurate 3D model update live beside it. Phase 1 is the general tool; the Moroccan
café preset (built from the owner's dimensioned 2D plan) comes after.

## Goals
- Split view: live 3D on the left, 2D editor on the right (resizable).
- Draw walls with snapping (grid, existing corners, 0/45/90°).
- AutoCAD-style exact input: type a length while drawing; edit any wall length,
  thickness or height numerically; changes propagate to connected geometry.
- Doors and windows placed on walls; they keep their position when walls change.
- Rooms detected automatically from closed wall loops, with area labels and floors.
- Roof slab and **cornice** (exterior roofline profile, optional interior crown
  molding) swept along the building outline with clean mitred corners.
- Plan underlay image with opacity and two-point scale calibration for tracing.
- Undo/redo, browser auto-save, JSON import/export.

## Non-goals (Phase 1)
Full parametric constraint solver, furniture library, walkthrough mode, metrics,
café preset. The model is designed so these can be added without rewrites.

## Approaches considered
1. **Connected wall graph + stretch (chosen).** Walls share corner nodes. Changing a
   wall length moves everything beyond the moved end along the wall axis
   (AutoCAD STRETCH): perpendicular walls translate, crossing walls stretch, square
   corners stay square. Predictable, fast, testable.
2. Full parametric constraints (fixed lengths, parallel, perpendicular) solved
   together — most powerful, much heavier, confusing when constraints conflict.
   Can be layered on later as "locked dimensions".
3. Independent segments — rejected: nothing follows an edit.

## Architecture
- `src/model` — pure, typed plan data and commands (no React, no Three).
- `src/geometry` — pure geometry: vectors, wall footprints with mitres, room
  detection (planar faces), polygon offsetting, cornice sweep, prism meshes.
- `src/store` — Zustand store: plan, selection, tool, history, persistence.
- `src/editor2d` — SVG editor (tools, snapping, dimension lines, inline input).
- `src/view3d` — react-three-fiber scene built from geometry outputs.
- `src/ui` — layout, toolbar, properties panel.

Units are metres everywhere. Plan (x, y) maps to world (x, z), y-up in 3D.
Unit tests (Vitest) cover model and geometry; component tests cover key UI.
