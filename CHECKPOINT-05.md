# Checkpoint 05 — print placement and viewport (2026-12-31)
- Base: ddb903d977d4e3c4de1dd5e6a496ddaf7a4fb156 (published six-model studio).
- Explicit Move print mode and layer selector. Tap/drag a selected, visible, unlocked print on the 3D geometry; OrbitControls are disabled only while moving. Surface position and local normal persist with the layer; a gesture creates an undo snapshot.
- Corrected front/back leakage by projecting per layer onto the near surface and filtering outward-facing triangles. Opaque garment materials, removed bundled normal/bump/occlusion maps for a cleaner base; geometry unchanged. Increased print canvas to 2048 px and viewport DPR to 2.
- Light neutral viewport default, four swatches + custom color; PNG/JPEG can export current viewport color or original backgrounds.
- Automated thin-shell front/back/side decal regression test passes. Actual iPad gesture/render behavior needs user verification.
- No model changes in this checkpoint. Next checkpoint: evaluate flatter licensed assets, short sleeve, flag and two patch shapes; do not incorporate unverified or generated meshes.
