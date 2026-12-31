# AlberiQ 3D Pro · Third-party review · 14.1.0

## Source distribution

The release consists of tracked project sources, documentation, examples, build recipes and the lockfile. It excludes installed packages, container layers, printer firmware, machine and filament profiles, trained models, fonts, vendor logos, camera media and print jobs. The printer icon and demo illustrations are SVG source. Font names select locally available fonts. The separate quick-start movie is outside this review.

## Locked JavaScript dependencies

These declarations describe packages fetched during installation. A row is not a replacement for a package's notices. Links point to the exact package version.

| Package | Version | Declared license | License file in installed package |
| --- | --- | --- | --- |
| [agent-base](https://www.npmjs.com/package/agent-base/v/9.0.0) | 9.0.0 | MIT | Yes |
| [asn1.js](https://www.npmjs.com/package/asn1.js/v/5.4.1) | 5.4.1 | MIT | Yes |
| [bn.js](https://www.npmjs.com/package/bn.js/v/4.12.5) | 4.12.5 | MIT | Yes |
| [buffer-equal-constant-time](https://www.npmjs.com/package/buffer-equal-constant-time/v/1.0.1) | 1.0.1 | BSD-3-Clause | Yes |
| [debug](https://www.npmjs.com/package/debug/v/4.4.3) | 4.4.3 | MIT | Yes |
| [ecdsa-sig-formatter](https://www.npmjs.com/package/ecdsa-sig-formatter/v/1.0.11) | 1.0.11 | Apache-2.0 | Yes |
| [http_ece](https://www.npmjs.com/package/http_ece/v/1.2.1) | 1.2.1 | MIT | No |
| [https-proxy-agent](https://www.npmjs.com/package/https-proxy-agent/v/9.1.0) | 9.1.0 | MIT | Yes |
| [inherits](https://www.npmjs.com/package/inherits/v/2.0.4) | 2.0.4 | ISC | Yes |
| [jpeg-js](https://www.npmjs.com/package/jpeg-js/v/0.4.4) | 0.4.4 | BSD-3-Clause | Yes |
| [jwa](https://www.npmjs.com/package/jwa/v/2.0.1) | 2.0.1 | MIT | Yes |
| [jws](https://www.npmjs.com/package/jws/v/4.0.1) | 4.0.1 | MIT | Yes |
| [minimalistic-assert](https://www.npmjs.com/package/minimalistic-assert/v/1.0.1) | 1.0.1 | ISC | Yes |
| [ms](https://www.npmjs.com/package/ms/v/2.1.3) | 2.1.3 | MIT | Yes |
| [proxy-agent-negotiate](https://www.npmjs.com/package/proxy-agent-negotiate/v/1.1.0) | 1.1.0 | MIT | No |
| [safe-buffer](https://www.npmjs.com/package/safe-buffer/v/5.2.1) | 5.2.1 | MIT | Yes |
| [safer-buffer](https://www.npmjs.com/package/safer-buffer/v/2.1.2) | 2.1.2 | MIT | Yes |
| [web-push](https://www.npmjs.com/package/web-push/v/4.0.0) | 4.0.0 | MPL-2.0 | Yes |

- [http_ece upstream license](https://github.com/web-push-libs/encrypted-content-encoding/blob/676b0096206abc8b7689ea714c920a3c9a1d32dc/LICENSE) identifies Martin Thomson and MIT at the registry commit.
- [proxy-agent-negotiate](https://www.npmjs.com/package/proxy-agent-negotiate/v/1.1.0) declares MIT. The package lacks a standalone license and the registry metadata did not identify a source commit. Obtain the applicable copyright and permission notice before bundling this dependency.
- jpeg-js includes a separate Adobe redistribution notice in lib/encoder.js and an Apache 2.0 notice in lib/decoder.js. Retain the package and file-level notices when redistributing.
- [web-push](https://github.com/web-push-libs/web-push) has its own [MPL 2.0 obligations](https://www.mozilla.org/en-US/MPL/2.0/FAQ/). Preserve notices and provide access to corresponding covered source when distributing executable forms.

## Outside the source archive

The Dockerfile pulls Linux base images and installs additional software. Local builds include Node.js, Debian, PowerShell with bundled third-party notices, Python and FFmpeg. The Linux build examined for this review reported FFmpeg 5.1.9 under GPL version 2 or later. Package revisions may change between builds. Review the [FFmpeg licensing guidance](https://ffmpeg.org/legal.html), distribution packages and exact compiled options for each image.

[OrcaSlicer](https://github.com/OrcaSlicer/OrcaSlicer) is an optional separate executable under AGPL-3.0. No slicer distribution or vendor profiles are included. Users supply their own licensed profiles. Tailscale, optional OCR engines, Python libraries, model weights, GitHub Actions and services have separate terms. The setup guide references these tools.

**Release boundary.** Only share the source archive under this review. Before distributing an image, installer with dependencies or prebuilt binary, generate an inventory for the exact artifact, resolve missing notices, retain license texts and arrange any required corresponding source. Run `npm run rights` after a clean install to check the source inventory.

## Development tools

The separately locked quality directory uses ESLint for source checks and Playwright (Apache-2.0) for browser tests. Playwright downloads separate Chromium and WebKit binaries for local testing and CI. The repository and application image do not distribute those browsers. Its development dependencies are installed only for contributors and CI. They are excluded from the panel, the release package inventory above and the container build context.
