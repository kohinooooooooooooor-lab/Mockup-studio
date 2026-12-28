# Mockup Studio — checkpoint 01
Based on jericNuez/shirt-designer (MIT; original LICENSE retained).
Original repository: https://github.com/jericNuez/shirt-designer

## Implemented and compiled
- 57 original source/config files copied; modified existing React/Three.js editor rather than starting from zero.
- Six named import slots, custom GLB import, local IndexedDB persistence, model rotation.
- Generic mesh normalization and projected front/back/side decals using the original layer canvas/rendering system.
- Preserved color, lighting, 2D design, PNG/PSD export UI; feedback webhook disconnected from UI.
- Relative Vite base, web app manifest, app icons, GitHub Pages workflow.

## Not complete
- The six model files are NOT bundled. File provenance and redistribution rights must be verified for each asset, and files must be downloaded and checked; source GLB has unverified asset provenance and is intentionally excluded. See model-source table.
- Actual iPad Safari, touch interaction, color and projection quality, and PNG export remain untested. The local browser binary was unavailable; a GLB import smoke test is included but not run successfully.
- New GitHub repository not yet created/accessible; publishing waits for user to create it and enable Pages (Settings > Pages > Source: GitHub Actions).
- Install via Safari Share > Add to Home Screen after deployment.
- Model names are import slots, not actual loaded assets. Projection assumes Y-up and front +Z; manual rotation can correct orientation visually, but accurate model-specific decal calibration is pending.

## Model candidates
Check original authors, CC BY terms (attribution required), original file type, geometry, UVs, and authorship.
- Oversize T-shirt: darklord3d, https://sketchfab.com/3d-models/oversize-t-shirt-free-679118b2f75548daaff9910f1aad90bc
- Hoodie: Virtual Pandora (CLO3D), https://sketchfab.com/3d-models/hoodie-97611a53e3b846f69e0655b210f72b2f
- Sweatshirt: Alexander Kurmanin, https://sketchfab.com/3d-models/female-sweatshirt-for-metahuman-3b58e05f01e1476a9205dcd4f0fd31fa
- Bomber: Arsen Ismailov (Marvelous Designer / Blender), https://sketchfab.com/3d-models/bomber-jacket-5817f81376c3490d941bb1b604881d26
- Cap: Scott VanArsdale, https://sketchfab.com/3d-models/baseball-cap-1c1d34d73fd94e6b9e8f82b1eb7194a0
- Tote: no approved candidate yet.

To bundle an approved asset name it public/models/<slot-id>.glb and add an object with its id, author, source, license to public/models/catalog.json. 
