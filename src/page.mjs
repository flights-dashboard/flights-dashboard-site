const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Replaces {name} in a text with the given HTML (already escaped by the caller). */
const fill = (text, values) => esc(text).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '')

const IMAGES = {
  map: { src: 'traffic-map', width: 1600, height: 1455 },
  phases: { src: 'flight-phases', width: 1600, height: 1400 },
  journey: { src: 'flight-journey', width: 1600, height: 1718 },
  journeyPhone: { src: 'flight-journey-phone', width: 600, height: 1299 },
}

// Negotiates the language of `/` like the app: saved choice, then the browser languages, then English.
// Chinese: traditional tags (zh-Hant, zh-TW, zh-HK, zh-MO) do not map to Simplified Chinese.
const redirectScript = (config) => {
  const paths = Object.fromEntries(config.languages.map((l) => [l.tag.toLowerCase(), l.path]))
  return `(function(){try{
var P=${JSON.stringify(paths)},F=${JSON.stringify(config.fallbackLanguage)},K='fd.language',s=null;
try{s=localStorage.getItem(K)}catch(e){}
var t=null;
if(s&&P[s.toLowerCase()]!==undefined){t=s.toLowerCase()}else{
var L=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||F];
for(var i=0;i<L.length&&!t;i++){var n=String(L[i]).trim().toLowerCase(),p=n.split('-')[0];
if(P[n]!==undefined){t=n}else if(p==='zh'){if(!/-hant|-(tw|hk|mo)(-|$)/.test(n))t='zh-hans'}
else{for(var k in P){if(k.split('-')[0]===p){t=k;break}}}}}
if(t&&P[t]){location.replace('/'+P[t]+'/')}
}catch(e){}})();`
}

const saveScript = `document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-language]');if(!a)return;try{localStorage.setItem('fd.language',a.getAttribute('data-language'))}catch(x){}});`

export function renderPage({ config, language, texts, releases, notFound = false }) {
  const t = (key, values) => fill(texts[key], values ?? {})
  const plain = (key) => esc(texts[key])
  const base = (l) => `${config.origin}/${l.path ? `${l.path}/` : ''}`
  const asset = (path) => `/${path}`
  const home = config.languages[0]
  const link = ([name, href]) => `<a href="${esc(href)}" rel="noopener">${esc(name)}</a>`
  const c = config.credits
  const year = new Date().getFullYear()
  const hasReleases = releases.length > 0

  const image = (key, altKey, extra = '') => {
    const { src, width, height } = IMAGES[key]
    return `<img src="${asset(`img/${src}.webp`)}" width="${width}" height="${height}" alt="${plain(altKey)}" loading="lazy" decoding="async"${extra}>`
  }
  const points = (prefixKey) => `<ul class="points">${[1, 2, 3].map((n) => `<li>${plain(`${prefixKey}.p${n}`)}</li>`).join('')}</ul>`

  const alternates = [
    ...config.languages.map((l) => `<link rel="alternate" hreflang="${l.tag}" href="${base(l)}">`),
    `<link rel="alternate" hreflang="x-default" href="${base(home)}">`,
  ].join('\n  ')
  const ogLocales = config.languages
    .filter((l) => l.tag !== language.tag)
    .map((l) => `<meta property="og:locale:alternate" content="${l.og}">`)
    .join('\n  ')
  const ogImage = `${config.origin}/brand/og-image.png`

  const languageMenu = `
      <details class="language">
        <summary aria-label="${plain('a11y.language')}"><span aria-hidden="true">${esc(language.short)}</span></summary>
        <ul>${config.languages
          .map(
            (l) =>
              `<li><a href="/${l.path ? `${l.path}/` : ''}" hreflang="${l.tag}" lang="${l.tag}" data-language="${l.tag}"${l.tag === language.tag ? ' aria-current="true"' : ''}>${esc(l.name)}</a></li>`,
          )
          .join('')}</ul>
      </details>`

  const releaseSection = hasReleases
    ? `
    <section class="section" id="whats-new" aria-labelledby="news-title">
      <div class="wrap narrow">
        <h2 id="news-title">${plain('news.title')}</h2>
        ${releases
          .map(
            (r) => `<article class="release">
          <h3>${t('news.version', { version: esc(r.version) })} <time datetime="${esc(r.date)}">${esc(r.date)}</time></h3>
          <ul>${r.notes[language.tag].map((note) => `<li>${esc(note)}</li>`).join('')}</ul>
        </article>`,
          )
          .join('\n        ')}
      </div>
    </section>`
    : ''

  return `<!DOCTYPE html>
<html lang="${language.tag}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${plain('meta.title')}</title>
  <meta name="description" content="${plain('meta.description')}">
  <meta name="theme-color" content="#3f97e0">
  ${notFound ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${base(language)}">\n  ${alternates}`}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Flights Dashboard">
  <meta property="og:title" content="${plain('meta.title')}">
  <meta property="og:description" content="${plain('meta.description')}">
  <meta property="og:url" content="${base(language)}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${plain('meta.ogAlt')}">
  <meta property="og:locale" content="${language.og}">
  ${ogLocales}
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/brand/favicon.svg" type="image/svg+xml">
  <link rel="icon" href="/brand/favicon-96x96.png" sizes="96x96" type="image/png">
  <link rel="shortcut icon" href="/brand/favicon.ico">
  <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
  <link rel="preload" href="/fonts/josefin-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/site.css">
  <script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Flights Dashboard',
    url: base(language),
    inLanguage: language.tag,
    description: texts['meta.description'],
  })}</script>
  ${language.path === '' && !notFound ? `<script>${redirectScript(config)}</script>` : ''}
</head>
<body>
  <a class="skip" href="#main">${plain('a11y.skip')}</a>
  <header class="top">
    <div class="sky" aria-hidden="true"><span class="cloud c1"></span><span class="cloud c2"></span><span class="cloud c3"></span></div>
    <div class="wrap bar">
      <a class="brand" href="/${language.path ? `${language.path}/` : ''}"><img src="/brand/home-lockup.png" width="1566" height="522" alt="Flights Dashboard"></a>
      <nav aria-label="${plain('a11y.mainNav')}">
        <a href="#features">${plain('nav.features')}</a>
        ${hasReleases ? `<a href="#whats-new">${plain('nav.whatsNew')}</a>` : ''}
      </nav>
      ${languageMenu}
      <a class="button small" href="${esc(config.appUrl)}">${plain('nav.openMap')}</a>
    </div>
  </header>
  <main id="main">
    <section class="hero" aria-labelledby="hero-title">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <h1 id="hero-title">${plain('hero.title')}</h1>
          <p class="lead">${plain('hero.text')}</p>
          <p class="actions"><a class="button" href="${esc(config.appUrl)}">${plain('hero.cta')}</a> <a class="ghost" href="#features">${plain('hero.more')}</a></p>
        </div>
        <figure class="shot hero-shot">${image('map', 'hero.alt').replace('loading="lazy" ', '').replace('<img ', '<img fetchpriority="high" ')}</figure>
      </div>
      <img class="plane" src="/brand/plane.svg" width="400" height="120" alt="" aria-hidden="true">
    </section>

    <section class="section" id="features" aria-labelledby="features-title">
      <div class="wrap">
        <h2 id="features-title" class="center">${plain('features.title')}</h2>

        <article class="feature" aria-labelledby="map-title">
          <div class="feature-copy"><h3 id="map-title">${plain('map.title')}</h3><p>${plain('map.text')}</p>${points('map')}</div>
          <figure class="shot">${image('map', 'map.alt')}</figure>
        </article>

        <article class="feature flip" aria-labelledby="phases-title">
          <div class="feature-copy"><h3 id="phases-title">${plain('phases.title')}</h3><p>${plain('phases.text')}</p>${points('phases')}</div>
          <figure class="shot">${image('phases', 'phases.alt')}</figure>
        </article>

        <article class="feature" aria-labelledby="journey-title">
          <div class="feature-copy"><h3 id="journey-title">${plain('journey.title')}</h3><p>${plain('journey.text')}</p>${points('journey')}</div>
          <div class="shots">
            <figure class="shot">${image('journey', 'journey.alt')}</figure>
            <figure class="shot phone">${image('journeyPhone', 'journey.altPhone')}</figure>
          </div>
        </article>
      </div>
    </section>

    <section class="section tint" aria-labelledby="everywhere-title">
      <div class="wrap">
        <h2 id="everywhere-title" class="center">${plain('everywhere.title')}</h2>
        <div class="cards">
          ${['screens', 'languages', 'freshness']
            .map((k) => `<div class="card"><h3>${plain(`everywhere.${k}.title`)}</h3><p>${plain(`everywhere.${k}.text`)}</p></div>`)
            .join('\n          ')}
        </div>
      </div>
    </section>
${releaseSection}
    <section class="section center-cta" aria-labelledby="cta-title">
      <div class="wrap narrow center">
        <h2 id="cta-title">${plain('cta.title')}</h2>
        <p>${plain('cta.text')}</p>
        <p><a class="button" href="${esc(config.appUrl)}">${plain('hero.cta')}</a></p>
      </div>
    </section>
  </main>
  <footer class="foot">
    <div class="wrap">
      <h2>${plain('footer.credits')}</h2>
      <p>${t('footer.maps', { openfreemap: link(c.openfreemap), openmaptiles: link(c.openmaptiles), osm: link([texts['footer.maps.osm'], c.osm[1]]) })}</p>
      <p>${t('footer.data', { opensky: link(c.opensky), flyitalyadsb: link(c.flyitalyadsb), airlabs: link(c.airlabs) })}</p>
      <p>${plain('footer.coverage')}</p>
      <ul class="links">
        <li><a href="mailto:${esc(config.feedbackEmail)}">${plain('footer.feedback')}</a></li>
        <li><a href="${esc(config.kofiUrl)}" rel="noopener">${plain('footer.support')}</a></li>
        <li><a href="${esc(config.xUrl)}" rel="noopener">${plain('footer.x')}</a></li>
      </ul>
      <p class="copy">${t('footer.copyright', { year })}</p>
    </div>
  </footer>
  <script>${saveScript}</script>
</body>
</html>
`
}
