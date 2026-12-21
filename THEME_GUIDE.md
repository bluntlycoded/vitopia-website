# Theme guide

## The three themes

| | Rangverse | Navarasa | Maya |
|---|---|---|---|
| Idea | Hand-painted festival poster in liquid light | Nine classical emotions as nine acts on one stage | Floating temple ruins and golden portals |
| Navigation | Poster bar | Centred stage pelmet | Orbit rail; dock on phones |
| Hero | Painted lettering, sun, performers | Circular selector of nine masks | 3D scene the camera flies through |
| Background | Liquid colour shader | Cloth shader, re-dyed by emotion | Nebula, stars and 3D objects |
| Particles | Paint drops | Lamp embers | Stardust |
| Cursor | Ink | Lamp | Stars |
| Type | Shrikhand, Anek Latin | Rozha One, Mukta | Forum, Hind |

## Files

```
src/lib/theme/definitions.ts   names, colours, fonts, list of effects
src/lib/theme/config.ts        validates admin settings and turns them into CSS custom properties
src/themes/types.ts            ThemeKit: what each theme must supply
src/themes/registry.ts         slug to kit
src/themes/<slug>/index.tsx    markup (server components)
src/themes/<slug>/styles.css   look, scoped to [data-theme="<slug>"]
src/themes/<slug>/Scene.tsx    WebGL, loaded in the browser only when the theme is active
src/themes/<slug>/Cursor.tsx   pointer trail
```

## Adding a theme

1. Add its slug and definition in `definitions.ts`. TypeScript then lists everything that is missing.
2. Implement `ThemeKit` in `src/themes/<slug>/index.tsx` and register it in `registry.ts`.
3. Add its scene to `SceneSlot.tsx` and its cursor to `EffectsRuntime.tsx`.
4. Import its `styles.css` where the others are imported, and scope every rule.
5. Write a migration that inserts rows into `themes` and `theme_settings`.
6. Run the tests. They cover every theme in `THEME_SLUGS`; add the new slug to `tests/e2e/helpers.ts`.

## Rules worth keeping

- Read colours from `--bg`, `--surface`, `--ink`, `--muted`, `--primary`, `--secondary`, `--accent`, `--highlight`, or Customise will not affect them.
- Ask `useQuality().on("effect")` before animating. It covers the admin switches, reduced motion, weak devices and missing WebGL.
- Give every scene a CSS background that works without it.
- Clean up in the effect's return function: animation frames, listeners, geometry.
- Scroll effects are attributes: `data-depth` (parallax), `data-spin`, `data-slide`.
