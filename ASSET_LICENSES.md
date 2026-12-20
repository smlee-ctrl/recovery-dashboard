# Asset licenses

## 3D body and nervous system: `models/body.glb`, `models/cns.glb`

The skin, muscles, bones, brain, spinal cord and peripheral nerves in `models/body.glb`, and the brain, spinal cord,
vertebrae, discs and spinal nerve roots in `models/cns.glb`, are derived from:

- **Z-Anatomy**, the libre 3D atlas of anatomy, by Gauthier Kervyn (design, 3D, anatomy) and Marcin Zielinski
  (Python script). Licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
  Source: https://github.com/Z-Anatomy/Models-of-human-anatomy (`Z-Anatomy.zip`, `Startup.blend`)
- Z-Anatomy's models are derived from **BodyParts3D**, © The Database Center for Life Science (DBCLS),
  licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) according to the BodyParts3D README.

### Changes made

`scripts/build-body-asset.py`, `scripts/build-cns-asset.py` (both run in Blender 4.5) and `scripts/optimize-body.sh`
made these changes:

- Merged the atlas's body-surface patches into one skin shell.
- Grouped muscles into Myo's 18 readiness regions.
- Split the spinal cord into cervical, thoracic, lumbar and sacral segments.
- Built nerve tubes from the atlas's nerve curves.
- Built vertebral bodies from the convex hull of neighbouring intervertebral discs.
- Voxel-remeshed the brain for the nervous-system model, and grouped spinal nerve roots by the level they leave at.
- Decimated, rescaled and compressed the results with meshopt.

### ShareAlike

Because of the ShareAlike term, `models/body.glb`, `models/cns.glb` and any model derived from them are also licensed under
**CC BY-SA 4.0**. This applies to the model only, not to the rest of this dashboard's code.

The credit is also shown in the dashboard under "How this dashboard works".
