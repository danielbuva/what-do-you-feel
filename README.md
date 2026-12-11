# What do you feel?

A free, private 3D prototype for giving an experience a color, a shape, a place on the body and a name. Start with any one of them. Change your mind, add another feeling, or leave it unfinished.

## Try it locally

Use a current Node.js runtime with pnpm 11. This checkout was tested with Node 26 and pnpm 11.9.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Run `pnpm check`, `pnpm test` and `pnpm build` to verify changes. `pnpm serve` previews the static production build in `dist/`. No account, API keys, database, model or model download are needed.

- **Color**. Spin the sphere. Tap a bead, change palettes, or mix a color with the picker or a six-digit hex value.
- **Shape**. Rotate a form and vary its size and texture. Draw accepts a continuous outline. Move its points and adjust how thick the resulting solid should be.
- **Body**. Tap to place a shape. Drag it to move it. Turn the body to see depth from the side. A negative depth sinks the shape in and a positive depth lifts it away from its anchor. Intensity changes brightness and pulse. Tap another spot to add a feeling or use My feelings to switch between them.
- **Name**. Use your own language. Tap or drag words toward the shape. Browse all names to search 144 words and glosses. Several words can fit.
- **Explore**. Start with a story, consider a question, edit descriptions, reflect, or sit with the experience. No path has to be completed.

The app keeps a session in memory by default. Refreshing normally clears it. Settings can keep it across reloads in tab storage, which browsers can restore. Clear session removes the app's stored copy too. There is no sync or analytics. Copying a draft explicitly sends it to the system clipboard.

Settings also offers reduced motion and an alternative to 3D. The palette, outline editor, 17 named body locations, depth controls, vocabulary and text tools work without WebGL.

## Project notes

- [Audit, scope, architecture and roadmap](docs/restoration.md)
- [Research and comparable products](docs/research.md)
- [Local language comparison, failure cases and evaluation rubric](docs/inference.md)
- [Asset provenance and licenses](docs/credits.md)
