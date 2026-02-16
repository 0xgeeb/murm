# Murmuration

Next.js + Three.js real-time starling murmuration simulation.

## Architecture

- `src/lib/boids.ts` — Boids engine with spatial hash grid for O(n) neighbor lookups. Implements separation, alignment, cohesion, global flock-center attraction, wind, and soft bounds.
- `src/components/Murmuration.tsx` — Three.js InstancedMesh renderer (4,000 bird instances), orients each bird along its velocity vector, orbiting camera tracks flock center-of-mass.
- `src/components/TwilightSky.tsx` — Shader-based sky dome with twilight gradient (indigo → plum → amber).
- `src/components/Scene.tsx` — R3F Canvas with lighting, fog, bloom, and vignette post-processing.
- `src/app/page.tsx` — Client page with dynamic import (no SSR for Three.js), fading title overlay.

## Current state

- Predator was removed (user request).
- Flock fragmentation was an issue — fixed by adding `globalCohesionForce` (pulls birds toward flock center-of-mass, strength scales with distance so stragglers feel it more).
- Performance was tanked by wide neighbor distances — fixed by reducing alignment/cohesion radii and capping neighbor checks at 30 per boid.

## TODO — tuning the simulation to look like a real murmuration

The simulation doesn't look quite right yet. Key reference: https://www.youtube.com/shorts/3uFC50hZ9PM

The user wants the flock to behave like a real murmuration — staying as one cohesive body that stretches into ribbons/sheets, splits into at most 2-3 clusters briefly, then merges back. Current parameters may still need adjustment. User couldn't describe what's off yet — next step is for them to share screenshots or describe what needs changing, or we add a live parameter tuning UI (leva/dat.gui).

### Tunable parameters in `DEFAULT_PARAMS`:
- `separationDist` / `separationForce` — how aggressively birds avoid crowding
- `alignmentDist` / `alignmentForce` — range and strength of velocity matching
- `cohesionDist` / `cohesionForce` — range and strength of local neighbor attraction
- `globalCohesionForce` — pull toward flock center (prevents fragmentation)
- `maxSpeed` / `minSpeed` — speed clamp range
- `boundSize` / `boundForce` — soft boundary that keeps flock in view
- `windForce` — slowly rotating ambient wind for organic movement
