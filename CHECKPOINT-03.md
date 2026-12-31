# Mockup Studio — checkpoint 03 (2026-12-31)

## Verified
- Sketchfab authentication completed; official download buttons used for six GLB files.
- Six GLB version 2 binaries are stored at `/workspace/scratch/e391ba6eeb47/mockup-studio/public/models/` in the selected execution environment. Actual embedded CC BY 4.0 license, source and creator metadata were inspected. All six contain texture UV attributes and no external file references.
- Created `catalog.json` with author, title, source, license URL, date, provenance notes, bytes and SHA-256, and `CREDITS.md` in that directory. Source files remain unchanged. Updated existing ModelBar, modelStore and TShirtModel to display attribution and allow clean fabric recoloring without original base-color maps on bundled models. Local dist/models contains all six GLBs.
- Original files:
  - oversize.glb 12795688 bytes SHA256 7b6712aa7813caf0c7491b650a89313176f61207bc7365f2ff724e32983cc22d (erebus3d, 2023, source traditional FBX garment mesh evidence, creator does not explicitly confirm non-AI process)
  - hoodie.glb 7140940 bytes SHA256 1a51e55972c8f5d1cdc4e629cd6daa48722f330c8251373018aba1b1a9f4bb7d (Virtual Pandora, CLO3D 2021)
  - sweatshirt.glb 2594928 bytes SHA256 98bbc965c8bfba0bb346e161b1e96a6e29f253dc8c5427777fe3089fdad1c282 (Alexander Kurmanin, 2023, CLO3D tags)
  - bomber.glb 3149852 bytes SHA256 b8bdc23ecbf7a3cfed3d74db21cf9dae7fe3cb213a28e55cd32f0227e1f956fb (Arsen Ismailov, Marvelous Designer/Blender)
  - cap.glb 7255444 bytes SHA256 fb7209db19b4c54447ff6af4ea109c9fbd8d780f30b848575279786f7e899250 (Scott VanArsdale, 2017)
  - tote.glb 731152 bytes SHA256 a8b87b28005376dbb5f3457e6f92be773bd9345e02193ffa83ac16c1b165f107 (eeelabvisual, 2021; pre-generative-3D era; batik print removed in rendering only)

## Remaining — resume here
- Browser GitHub bulk upload failed with Transport closed; remote public/models directory last verified still contained only empty catalog.json. No asset upload commit verified. Subsequent connector blob attempt interrupted by environment going offline; do not assume successful upload.
- Recover local project with six files, verify hashes, then transfer models, catalog, CREDITS.md and three changed TypeScript files as one commit if possible. No need to re-download unless local files lost. Confirm exact non-generative provenance of oversize candidate or replace with a documented conventional model before release.
- Verify build exit, deployment, 3D rendering for all six, color/print/PNG export and tablet usability. Existing public editor remains at https://kohinooooooooooooor-lab.github.io/Mockup-studio/.
