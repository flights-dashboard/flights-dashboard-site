# Changelog

All notable changes to this project are documented in this file, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased] [0.1.0-SNAPSHOT] - ?-?-2027

### Changed

- The footer has the grass of the app, is more compact and shows 2027 ([#5](https://github.com/flights-dashboard/flights-dashboard-site/pull/5)).
- Footer no longer shows the coverage, navigation and screenshot-language note ([flights-dashboard-ui#518](https://github.com/flights-dashboard/flights-dashboard-ui/issues/518)).

### Added

- German (`/de/`), Italian (`/it/`) and Portuguese (`/pt/`, European copy) versions of the website; native review pending ([#6](https://github.com/flights-dashboard/flights-dashboard-site/issues/6)).
- Informative single-page website in five languages (en, es, fr, ja, zh-Hans), one URL each, with canonical and `hreflang`, `robots.txt`, `sitemap.xml` and Open Graph image ([flights-dashboard-ui#518](https://github.com/flights-dashboard/flights-dashboard-ui/issues/518)).
- Build and deploy to GitHub Pages with GitHub Actions; the build fails when a language misses a text.
