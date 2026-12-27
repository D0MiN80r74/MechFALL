# MECHFALL — Descent Protocol

A browser-based 2.5D sci-fi falling game prototype. The first build focuses on the core descent loop: steering, hazards, collisions, damage, detached mech components and pilot survival.

## Run it

Open [GitHub Pages](https://d0min80r74.github.io/MechFALL/) after enabling Pages in the repository settings.

For local testing, open `index.html` in a modern browser. The prototype uses vanilla HTML, CSS and JavaScript; it has no build step or external game-engine dependency. An internet connection is used for the optional Google Fonts stylesheet.

## Controls

- **PC:** A / D or Left / Right — steer; Space — thruster burst; P — pause; R — restart.
- **Mobile / tablet:** use the on-screen ◀, THRUST and ▶ buttons. Hold a direction to steer and hold THRUST for a burst. Tap the on-screen start / retry buttons to begin a run.
- The layout adapts to narrow portrait screens and landscape devices.

## Current prototype features

- Obstacles arranged through a vertical alien-chasm environment.
- A controllable, articulated mech drawn on a 2D canvas.
- Descent speed, depth, elapsed time and impact telemetry.
- Separate pilot vitality and mech frame integrity.
- Individual component condition for head, torso, arms and legs.
- Component detachment, debris, impact sparks and damage feedback.
- Pilot failure and descent-complete screens.

## Next development milestones

1. Replace placeholder mech artwork with layered, higher-detail mech and pilot sprites.
2. Improve collision shapes and add component-specific impact locations.
3. Make detached parts visibly match the component lost and affect balance / handling.
4. Add destructible obstacles and varied hazard patterns.
5. Add level selection, then the workshop / repair and customisation loop.

## Project direction

2.5D presentation, realistic sci-fi art direction and arcade accessibility. The long-term goal is a physics-driven mech descent game where damage changes how the mech falls and the pilot must survive the run.
