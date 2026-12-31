# Checkpoint 07 — further garment quality pass (2026-12-31)
- Compared candidate GLBs by inspecting actual mesh geometry (no AI-generated assets).
- Replaced hoodie with Alexander Kurmanin's May 2022 model (CC BY 4.0), smoother broad torso; folds remain on sleeves and hood.
- Replaced sweatshirt with MadeByYeshe's 2025 long-sleeve sweater (CC BY 4.0, creator states Marvelous Designer/Blender/Substance Painter), straighter front and rear. 7,424 triangles versus prior 3,990; original source GLB unchanged. Sleeves retain mild creasing.
- Compared Nathaniel Onandia's 2020 bomber; rejected because it still has deep creases/faceting and less geometry than current bomber. Retained current bomber. Cap already reasonably smooth.
- Oversize, round patch, rectangular patch remain **import slots, not preloaded assets**. Paid/reference candidates: https://3dexport.com/3d-model-white-round-embroidered-patch-lying-embroidery-circle-badge-505701 and https://www.turbosquid.com/3d-models/3d-white-rectangular-embroidered-patch-lying-embroidery-rectangle-badge-model-2225146; redistribution rights for public raw GLB not confirmed. Non-AI requirement prevents using generated models. No purchase made.
- Local production build and geometry projection regression tests passed at checkpoint 06; 07 changes model files/catalog, source links, and cache version only.
- Existing models remain recoverable in Git history. Six ready-to-use bundled GLBs: short sleeve T-shirt, hoodie, sweatshirt, bomber, cap, flag. Catalog includes nine selectable entries including three import slots.
