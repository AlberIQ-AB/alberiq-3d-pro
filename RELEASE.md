# AlberiQ 3D Pro · Maintainer checklist

**Complete the attended tests before tagging a stable release.** Do not publish earlier archives, branches or commit history containing the former permissive terms. Prepare a clean snapshot. Review platform rights including public forks before choosing visibility. Confirm rights to all included contributions.

1. Run `npm run rights` after a clean install. Limit this release to the tracked source tree. Exclude built images, third-party bundles and separate media. Review the full Git tree, history, contributor identities, license, third-party notices and artwork. Exclude real data, deployment notes, device credentials and profiles. Run `node c5-history-check.mjs` in a full clone. Automated checks only cover known patterns.
2. Follow the [development tests](README.md) in a clean checkout. Build with `docker build --target live -t c5-test .` and run `docker run --rm --network none --cap-drop ALL c5-test node c5-live-test.mjs`. Complete the attended checks in [ROADMAP](ROADMAP.md).
3. Confirm repository owner, visibility and support contacts before publishing. Use a clean source archive when history is unnecessary. Verify the archive on a second installation and publish its SHA-256 digest alongside the release.
4. Before inviting contributions, configure private vulnerability reporting, review requirements and read-only workflow permissions. Enable Discussions with Ideas, Q&A and Show and tell. Pin the safety and privacy guidance. Keep automation separate from printer networks.
5. Require green CI on the chosen commit. Tag the approved revision and include tested platforms, known limitations and rollback instructions in the release notes.

## 13.1 preview verification

Use synthetic data first. Exercise overview, job review, both camera modes, camera loss and reconnect, search, roll filters, events and assessment filters. Check 320, 390, 768, 1024 and 1440 px layouts. Browser emulation leaves physical Safari, hardware, real camera latency and clean-install acceptance open. Track results against the [roadmap](ROADMAP.md).

Before upgrading, keep the previous revision, dependencies, configuration and a verified private backup. During idle maintenance, restore the previous application and matching settings if needed. Follow [recovery](RECOVERY.md) for private data. Confirm read-only status, camera freshness and queue integrity before enabling control again.
