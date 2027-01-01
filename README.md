# EL HEKAYA

Run: `python3 -m http.server 8080` then open http://localhost:8080
Deploy: push to GitHub, import in Vercel (static, no build step).

## Stage 2
Shubra-inspired district. All geometry and textures are generated in code (js/world); no third-party assets.

## Hossam model
Put a rigged GLB at assets/models/hossam.glb (faces +Z, feet at origin, metres). Clips: Idle, Walk, Run, Sprint, Jump, Fall, Land, Crouch, CrouchWalk, Interact. Missing clips fall back. Morph targets named *blink* are animated.
