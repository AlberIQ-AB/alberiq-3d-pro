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

## 13.4 preview verification

Run the offline suite including c5-134-test.mjs. Test two camera inputs and one, exhausted or delayed snapshots, different run identifiers, a completed but unrated run, an interrupted run and an approved repeat. Confirm that existing free text and required preflight controls survive. Verify a first change with remapped slots. Follow the [five mobile tasks](FEATURES.md#five-mobile-tasks) in both orientations and after wake. Synthetic Edge and WebKit checks cannot establish hands-on Safari usability, camera latency or detection performance.

## 13.5 preview verification

Run the full suite including c5-135-test.mjs. Check interleaved heights, supports and open paths, blocked directions, missing geometry and preservation of the prior replay output. Confirm that a saved assessment preserves previous observations. Compare physical removal and cooled dimensions separately before accepting this milestone.

## 13.6 preview verification

Run the full suite including c5-136-test.mjs. Test duplicates, mixed inputs, shared spool margin, blocked or incomplete analysis, exact history and no-room responses. Check that edits clear the result, active jobs prevent requests and trial mode cannot queue. Validate actual setup time and physical clearance separately.

## 13.7 preview verification

Run npm test with Node 24 and PowerShell. Use simulated paired streams to verify that an identical frame, obscured view, brief motion and a lighting change cannot supply a second vote. Verify that changing views stops sampling, marks can be corrected and evaluation requires review. The synthetic timing fixtures use 1.5 second samples. They measure decision rules, not physical accuracy. Pending checks include synchronized, independently labelled real failures and normal runs on mobile hardware.

## 13.8 and 13.9 preview verification

1. Install the two lockfiles separately as described in CONTRIBUTING.md. Run lint, rights, test and the full-clone history check. Verify the effective translation values as well as key uniqueness.
2. Check both architecture digests against the [Microsoft release](https://github.com/PowerShell/PowerShell/releases/tag/v7.6.11). Recheck the [support window](https://learn.microsoft.com/en-us/powershell/scripting/install/powershell-support-lifecycle) and build the live target on the architecture being released. Run the isolated container tests above.
3. Review the pinned [Actions revisions](https://docs.github.com/en/actions/reference/security/secure-use), default branch rules, private reporting and Dependabot status. The public workflow cannot set repository permissions. Keep stable tags pending the physical checks.

## 14.0 verification

Test both generated scripts with the display library included. Exercise the read routes and the existing owner and control checks in the isolated container. Compare the queue and history before and after the panel restart. Check camera availability separately from incident-detection accuracy.

## Browser checks

Use Node 24 and run these commands from the repository root on a disposable Linux runner. Installing browser binaries and OS libraries requires network access. The UI tests intercept browser requests locally.

~~~sh
npm ci --ignore-scripts
npm ci --prefix quality --ignore-scripts
node quality/node_modules/playwright/cli.js install --with-deps --only-shell chromium webkit
npm run test:ui
~~~

Both engines run the application against synthetic data at 390 × 844, 768 × 1024 and 1366 × 800. Each also covers the phone simulator and the 1024 × 768 control panel with two synthetic camera streams. The suite checks Swedish and English navigation, saved jobs, history, horizontal overflow, primary touch targets, missing readings, read-only controls, status loss and recovery, camera timeout, reconnection and pause. Unexpected browser requests fail the fixture. No printer connection or real credentials are used.

On a phone and tablet, separately test the on-screen keyboard, rotation and waking from sleep. Confirm that camera timestamps and readings recover before relying on them. Record the device, browser, outcome and any mis-taps. Browser emulation cannot establish hardware safety or physical usability.

## Release inventories

From a clean source checkout with Node 24, run the commands below. Use a new, private output directory outside the checkout. Examples use a POSIX shell. On Windows use UTF-8 output. Protect the reference inventory separately from the copy it describes. Record the source commit or archive digest with it. An inventory made from a changed installation cannot establish trust on its own.

~~~sh
npm run test:release
node quality/release.mjs snapshot community . > ../community.json
node quality/release.mjs verify . ../community.json
node quality/release.mjs snapshot panel ../local-panel 14.2.0 > ../local.json
node quality/release.mjs compare ../community.json ../local.json
~~~

- **community** reads the package version, checks the lockfile, dashboard, simulator, setup and MCP labels, and records the exact SHA-256 of 81 application files. The tracked inventory test detects new application files that need classification. CI logs a digest of its generated JSON. Reproduce it from the same commit using LF checkout and the same output formatting.
- **panel** covers nine selected files, including browser assets, display logic, read routes, hub, panel and review helpers. Supply the version from the local deployment record. The title confirms major and minor only. The patch number is declared. Verify against previously trusted digests to check the actual build. This scope cannot establish the version of the entire server.
- **compare** reports version labels, changes in the intersection and names found on one side only. Full versus partial coverage always differs. Exit code 0 means equal, 2 means different, 1 means invalid input. **verify** requires an exact match and returns 1 for a mismatch.
- Both scopes use fixed file lists. No directory walk, configuration values, journal records, camera frames, source paths or host names are included. Keep local metadata private. The manifest does not sign a release or include dependencies, environment or service state. A file digest changes with line endings.

See the [rollback drill](RECOVERY.md#application-rollback-drill) for the next step.

## Release checks

Open the Offline tests summary for the exact **push** to the revision under review. A pull request may test a temporary merge commit. Check the workflow itself, the successful job conclusion, commit, run, attempt and inventory digest against trusted GitHub records. Missing summaries, interrupted jobs and unsuccessful steps block promotion. If checkout or Node fails there may be no report. A successful report covers the public source only.

Copy only the JSON after `RELEASE_REPORT=` from the last step into `../report.json`. Use a clean checkout of that revision with identical line endings and Node 24. Choose a new private path for each checklist.

```sh
node quality/gates.mjs template ../report.json > ../operator.json
node quality/gates.mjs review ../report.json ../operator.json
```

Record a reviewer and calendar date (YYYY-MM-DD). Leave each decision pending until observed. Set it to approved or rejected and add a private evidence reference. Cover the clean second installation, real iPhone and iPad Safari, supervised stock firmware print and physical result, service recovery from backup, and contribution rights and privacy review. Follow the [attended tests](ROADMAP.md) and [recovery procedure](RECOVERY.md). Keep identifying data and logs out of the repository.

Review exits 0 for complete approval, 2 for pending or blocked, and 1 for invalid inputs. It compares HEAD and the community inventory and ties the record to the run and attempt. The inputs are unsigned. The reviewer must verify provenance and evidence. The command never tags, deploys or controls hardware. The dashboard displays pending manual approval because it has no access to the private record. Verify private panel inventories independently.

## 14.4–14.6 preview verification

Exercise the review in both languages on saved jobs. Check a thin part with and without a nearby brim, an incomplete map and multiple contact regions. Compare two slices and a missing price. Verify rating edits, legacy notes, changed rolls, stale hashes and an interrupted run. Before adoption, grade the cooled part on the same spool and plate, compare recommendations with the actual sample and inspect the first layer. Keep physical evidence private.

## 14.7–15.0 preview verification

Replay synchronized losses and clean controls with lighting changes, occlusion and frozen frames. Compare usable time, delay, false alarms per hour and misses. Validate mesh and tool assumptions offline. Check trial aborts, changed spool assignments, packing, alternate order, splits, missing prices and energy against physical samples before adopting a profile. No automated test certifies hardware.

## 15.1 preview verification

Run the standard suites including c5-151-test.mjs. Verify off by default, origin checks, opt-out, destination changes, simultaneous visits, no failure retries, strict input and expiry. Exercise the footer in both languages and demo mode. The receiver is standalone source outside the live panel manifest. Review its copy and any deployment separately.

## 15.7 preview verification

Run **Offline tests** from the Actions tab on a selected branch once this workflow is on the default branch. Push and pull request events also run it. The Ubuntu job retains the existing release evidence, recovery, container and real browser tests. A separate Windows job runs the portable checks, including the simulator, client consent, local collector, stock estimates, freshness thresholds and browser headers. The Ubuntu job requires a successful Windows job. Its step summary remains scoped to Ubuntu. Review both jobs for the same commit.

Before enabling a hosted version count, verify the receiver and reporting reader accept both 15.1.0 and 15.7.0 on one UTC date. The sample collector supports both. Updating a hosted service is a separate operation. Check the WAF draft separately and keep the existing request limits.
