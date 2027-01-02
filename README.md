# Flights Dashboard site

Static informative website of [Flights Dashboard](https://flights-dashboard.com): what the project is, its three main features and a link to the live app. Published at <https://about.flights-dashboard.com>.

This repository is **public** on purpose (GitHub Pages on the Free plan). Do not commit secrets, internal URLs or links to private repositories.

## Use

```sh
npm run build     # writes dist/
npm test          # build checks (languages, hreflang, release notes)
npm run preview   # build and serve dist/ on http://localhost:4173/
```

No dependencies: Node 20+ only. The generator is `scripts/build.mjs`, the page is `src/page.mjs`, the styles `src/site.css`.

## Languages

`en` (reference), `es`, `fr`, `de`, `it`, `pt`, `ja`, `zh-Hans`, in `content/locales/<tag>.json`. URLs: `/`, `/es/`, `/fr/`, `/de/`, `/it/`, `/pt/`, `/ja/`, `/zh/`. Only `/` redirects: it follows the app's rule (saved choice, then browser languages, then English); the other URLs never redirect. The build fails if a language lacks a text or has an unknown one.

Translation review status: **fr, de, it, pt, ja and zh-Hans are pending review by a native speaker.** `pt` is one language for Portugal and Brazil, with European Portuguese copy. es and en are written by the project.

## Release notes (not published yet)

The "What's new" section and its menu link are hidden until `content/releases/<version>.json` exists:

```json
{ "version": "0.28.0", "date": "2026-12-01", "notes": { "en": ["..."], "es": ["..."], "fr": ["..."], "de": ["..."], "it": ["..."], "pt": ["..."], "ja": ["..."], "zh-Hans": ["..."] } }
```

Notes must be a user-facing summary reviewed by a person: the technical release notes link to private repositories and must not be published as they are.

## Design and screenshots

The page follows the design proposal in the app repository, `docs/design/website/website-preview.html` (layout, styles, texts in the first five languages, images and fonts come from it). The screenshots in `public/img/` were taken from flights-dashboard.com on 2026-12-26 (FE 0.27.2) with the UI in English; replace them with fresh captures when the app changes (automatic capture is out of scope).

Added to the design: a language-aware `/` and the "What's new" block hidden until there is a release file.

## Hosting

GitHub Pages, deployed by `.github/workflows/pages.yml` on every push to `main`. The custom domain comes from `dist/CNAME`, generated from `site.config.json`; the DNS `CNAME` record `about` → `flights-dashboard.github.io` is configured in Cloudflare.

The font is Josefin Sans (SIL Open Font License, see `public/fonts/LICENSE-josefin-sans.txt`), self-hosted.
