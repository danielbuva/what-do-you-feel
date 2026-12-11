# Restoring the spatial loop

11 December 2026 · Functional prototype

## What survived the audit

The baseline is [dd60183](https://github.com/danielbuva/what-do-you-feel/tree/dd60183). Only main was present. The README described the Vite starter. History showed a color sphere, selection, zoom to a deformable orb, a noise slider and a back transition. There was no body asset, emotion catalogue, session model or earlier product spec in this checkout. The owner's clarifications establish the four spatial interactions below as the original intent.

| Decision | Evidence and consequence |
| --- | --- |
| Retain the color sphere, selection zoom and shapeable orb | The original used 2,500 instanced beads on a Fibonacci sphere, animated shader uniforms, trackball rotation and periodic noise. Preserve direct manipulation, Fibonacci spacing, breathing, a picked bead expanding into an orb and adjustable noise. |
| Rework the palette | Rear colors showed through gaps and the swatches alone could never cover every color. Hide the far hemisphere, give each longitude a hue and use both poles for lightness. Use four palettes and an independent full sRGB picker. The 1,220 larger samples per palette are browsing aids. |
| Rework navigation and rendering | Pressing Continue twice on the original build reproduced an undefined scene access. A mutable index advanced even without a selection. Invisible controls remained interactive. Direct navigation and one persistent scene remove the need for a step index, separate UI tunnels, a GSAP camera timeline and a router for a single page. |
| Remove starter surface area | Drop unused theme widgets, test geometry, boilerplate branding, camera shake, decorative stars and external font assets. Keep the UI deliberately plain while testing the core loop. |

## Product contract

The persistent controls are Color, Shape, Body and Name. A new session opens on Color. Opening a tool alone records nothing. The visible lavender orb is a preview until a choice is made. A color opens Shape, and buttons offer nearby actions. Every tool remains independently reachable. A person's label and every word they select belong to one feeling. Two sensations in the same region can coexist. My feelings is the way to select them when the marks overlap.

The body is a collection of surface points. Moving along the surface changes the anchor. Moving inward or outward changes only signed depth. Rotating the figure reveals that offset. Descriptive qualities, free text and optional intensity are distinct from location and depth. A snapshot stores a single earlier map. The user can compare, update or clear it. Settling never changes intensity.

Explore opens the same session from a thought, a story, a request for words, a reflection or a pause. Questions and possible drafts are optional. Wording suggestions are editable, combinable and dismissible. An accepted draft becomes independent writing. Later edits to a mark do not overwrite it. Removing a feeling also removes its earlier marker, while independently edited text and answers stay. Clear session erases both.

## Implementation

- **State.** React owns one session. [Session helpers](../src/lib/session.ts) separate an active ID from the list of actual feelings, store each mark in body-local coordinates and derive language input without modifying the map. Color and shape can be described literally. Neither predicts an emotion. Questions linking a word with a location check that feeling's own words.
- **Rendering.** Vite and TypeScript build a static client. React Three Fiber and Three load separately. [Experience](../src/components/scene/Experience.tsx) keeps independent rotations, differentiates drag from tap, uses pointer capture and restores an interrupted preview. The palette projects visible bead centers for picking. One instanced draw reconstructs curved bead lighting on camera-facing quads. The transition starts at the selected bead. A reduced-motion preference skips the transition and renders on input. Normal idle animation requests up to 30 frames per second and pauses in hidden documents. Dragging requests immediate frames. Pixel ratio is capped at 1.75.
- **Geometry.** The freehand tool closes one stroke. The [mesher](../src/lib/three/sketch.ts) samples even-odd fill, derives height from distance to the edge and joins both sides. A lighter version runs on markers. Thin details can disappear at marker resolution. The optional body download is 99,974 bytes. A ray hits the invisible picking surface, then snaps to one of 7,142 particles. The normal determines signed depth. A line connects the marker and its anchor. The depth units are illustrative. The body represents no particular person's anatomy.
- **Names.** Each of 16 families has nine words. Native buttons surround the live shape and move closer on selection. The searchable list supports keyboard selection and glosses. The orbital layout is a projection around a 3D object. Distances express individual choices, with no universal emotion geometry.
- **Language.** [Local rules](../src/lib/language.ts) look for literal choices, contrast, uncertainty, change, circumstances and previously answered questions. The draft composer can turn short fragments into sentences. Longer accounts often stay close to the original language. [The comparison](inference.md) covers deterministic, local model, hybrid and possible hosted paths. The app makes zero inference calls.
- **Privacy.** Personal inputs stay in memory unless the person enables session storage. That store is tab-scoped, unencrypted and subject to browser restoration. The app has no registration, tracking, remote fonts, cloud storage or clinical assessment. Serving static files can still produce ordinary host access logs.

## Verification and next work

`pnpm check` covers Biome and TypeScript. `pnpm test` covers vocabulary integrity, ambiguous scenarios, non-leading prompts, per-marker association, privacy, navigation, picking geometry, depth, concave outlines and crossing strokes. `pnpm build` reports a large Three module at about 187 kB gzip. The app entry is about 94 kB and the scene about 63 kB gzip. These are build measurements, not a device performance benchmark.

Manual regression scenarios use invented examples.

1. Pick a color after a drag, sketch a concave outline, adjust thickness, tap the chest and turn sideways. Change depth in both directions. Check that the anchor remains stationary. Move to the belly and add a second shape. Confirm that selecting either restores its exact attributes.
2. Start by naming something “a little tug.” Combine two names from different families. Add a shape and a place later. Check that asking a question about another mark does not assign it those names.
3. With WebGL unavailable, start with “I want to leave but I want to stay.” Answer, switch tools, return, combine drafts and edit the result. Check default refresh, opt-in reload and explicit clearing.
4. Exercise reduced motion, keyboard-only selection, interrupted drags, quick mode changes, desktop rotation and small touch viewports. Use a physical device before making claims about frame rate, precision or battery use.

| Priority | Next test and decision |
| --- | --- |
| First | Watch people use the rough loop on real phones and with a screen reader. Can they move an existing mark, find a new one, and distinguish depth from intensity without coaching? Compare the point cloud with named locations. Fix misses and occlusion first. |
| Second | Test whether users need multiple disconnected strokes, free sculpture or a history beyond one snapshot. Check shape fidelity, performance and memory on lower-end devices before extending geometry. |
| Third | Test the 144-word catalogue and drafts with independent reviewers and new ambiguous scenarios. Check whether initial vocabulary groups anchor answers. Evaluate translations with native speakers. Consider optional inference only if the measured improvement merits the privacy and operating costs. |

Visual design remains open. A check-in can end at any moment. There is no completion metric.
