# AlberiQ 3D Pro · Contributing

Contribute privately or with authorization from an eligible school or nonprofit association. Submit work you have the right to share. By intentionally submitting a change for inclusion, you retain your copyright and give AlberIQ AB non-exclusive, royalty-free permission to review, test, adapt, maintain and distribute your contribution as part of this project under the [community license](LICENSE). This permission does not cover commercial licensing. Identify third-party material, its source, modifications and terms before review. Include permission for artwork and samples. Keep vendor profiles, logos and model files out of submissions. Update [the dependency inventory](THIRD_PARTY.md) and run `npm run rights` after changing dependencies.

Open an issue for ideas or reproducible bugs. Include the printer model, firmware, expected behavior and a minimal synthetic example. For a change, fork the project, work in a clean checkout and run `npm test` and `node review.mjs` after staging. Include the result in the pull request. Never attach raw logs, camera frames, network settings or real print jobs. Do not test CI against physical hardware. Changes to movement, heating, power or job control need simulated failure cases and an explicit human review.

## Source checks

Use Node 24. From the repository root run `npm ci --ignore-scripts`, `npm ci --prefix quality --ignore-scripts`, `npm run lint`, `npm run rights` and `npm test`. Add translations directly to the single words object. The checks include tests, the embedded telemetry script and negative fixtures for the quality rules. Keep the optional development dependencies outside the runtime installation.
