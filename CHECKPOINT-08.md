# Checkpoint 08 — real model projection verification
- Loaded the six actual catalog GLBs through Three GLTFLoader and checked front/back projected geometry. T-shirt, hoodie, sweatshirt, cap and flag produced nonempty front/back decals. A texture-decoder stub was used for Node geometry tests, not a browser/WebGL test.
- Found the actual bomber is open at center. Added nearby surface search for initial 2D-to-3D placement; dragging directly on 3D remains exact.
- Thin-shell front/back, independent flag sheet front/back, side, and open-garment regression tests pass. Actual bomber now has nonempty front decal.
- Live interaction on iPad Safari cannot be verified from the cloud browser (WebGL unavailable); please test Move print on your device.
