const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Replaces {name} in a text with the given HTML (already escaped by the caller). */
const fill = (text, values) => esc(text).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '')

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

const scripts = `document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-view]');if(!b)return;var box=b.closest('.zoom');box.querySelectorAll('[data-view]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});box.querySelectorAll('[data-img]').forEach(function(x){x.hidden=x.dataset.img!==b.dataset.view})});
document.addEventListener('change',function(e){var s=e.target;if(!s.matches||!s.matches('[data-lang]'))return;var o=s.selectedOptions[0];try{localStorage.setItem('fd.language',o.dataset.tag)}catch(x){}location.href=o.value});`

export function renderPage({ config, language, texts, releases, notFound = false }) {
  const t = (key, values) => fill(texts[key], values ?? {})
  const plain = (key) => esc(texts[key])
  const base = (l) => `${config.origin}/${l.path ? `${l.path}/` : ''}`
  const home = config.languages[0]
  const link = ([name, href]) => `<a href="${esc(href)}">${esc(name)}</a>`
  const c = config.credits
  const year = new Date().getFullYear()
  const hasReleases = releases.length > 0
  const img = (name, w, h, altKey, extra = '') => `<img src="/img/${name}.webp" alt="${altKey ? plain(altKey) : ''}" width="${w}" height="${h}"${extra}>`
  const lazy = ' loading="lazy"'
  const leg = (cls, titleKey, keys) => `<div class="leg ${cls}"><h3>${plain(titleKey)}</h3><ol>${keys.map((k) => `<li>${plain(`phase.${k}`)}</li>`).join('')}</ol></div>`

  const alternates = [
    ...config.languages.map((l) => `<link rel="alternate" hreflang="${l.tag}" href="${base(l)}">`),
    `<link rel="alternate" hreflang="x-default" href="${base(home)}">`,
  ].join('\n  ')
  const ogLocales = config.languages
    .filter((l) => l.tag !== language.tag)
    .map((l) => `<meta property="og:locale:alternate" content="${l.og}">`)
    .join('\n  ')

  const releaseSection = hasReleases
    ? `<section class="news wrap" id="news"><h2>${plain('news.title')}</h2>
${releases
  .map(
    (r) => `  <article><h3>${t('news.version', { version: esc(r.version) })} <time datetime="${esc(r.date)}">${esc(r.date)}</time></h3>
  <ul>${r.notes[language.tag].map((note) => `<li>${esc(note)}</li>`).join('')}</ul></article>`,
  )
  .join('\n')}
</section>`
    : ''

  return `<!DOCTYPE html>
<html lang="${language.tag}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${plain('meta.title')}</title>
  <meta name="description" content="${plain('meta.description')}">
  <meta name="theme-color" content="#2f8fdd">
  ${notFound ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${base(language)}">\n  ${alternates}`}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Flights Dashboard">
  <meta property="og:title" content="${plain('meta.title')}">
  <meta property="og:description" content="${plain('meta.description')}">
  <meta property="og:url" content="${base(language)}">
  <meta property="og:image" content="${config.origin}/brand/og-image.png">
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
  <link rel="preload" href="/fonts/josefin-700.woff2" as="font" type="font/woff2" crossorigin>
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
  <a class="brand" href="/${language.path ? `${language.path}/` : ''}"><img src="/img/lockup.webp" alt="Flights Dashboard" width="168" height="56"></a>
  <nav aria-label="${plain('a11y.mainNav')}">
    <a href="#features">${plain('nav.features')}</a>
    ${hasReleases ? `<a href="#news">${plain('nav.whatsNew')}</a>` : ''}
    <label class="lang"><span class="sr">${plain('a11y.language')}</span><select data-lang aria-label="${plain('a11y.language')}">${config.languages
      .map((l) => `<option value="/${l.path ? `${l.path}/` : ''}" data-tag="${l.tag}" lang="${l.tag}"${l.tag === language.tag ? ' selected' : ''}>${esc(l.name)}</option>`)
      .join('')}</select></label>
    <a class="btn small" href="${esc(config.appUrl)}">${plain('nav.openMap')}</a>
  </nav>
</header>
<main id="main">
<section class="hero">
  <img class="plane" src="/img/plane.webp" alt="" width="640" height="194">
  <div class="wrap">
    <h1>${plain('hero.title')}</h1>
    <p>${plain('hero.text')}</p>
    <p class="actions"><a class="btn" href="${esc(config.appUrl)}">${plain('nav.openMap')}</a><a class="more" href="#features">${plain('hero.more')}</a></p>
    <figure class="screen big">${img('hero', 1280, 772, 'hero.alt', ' fetchpriority="high"')}</figure>
  </div>
</section>

<section class="feature wrap" id="features">
  <div class="text">
    <h2>${plain('map.title')}</h2><p>${plain('map.text')}</p>
    <ul><li>${plain('map.p1')}</li><li>${plain('map.p2')}</li><li>${plain('map.p3')}</li></ul>
  </div>
  <div class="media zoom">
    <div class="seg" role="group"><button type="button" data-view="world" aria-pressed="false">${plain('map.world')}</button><button type="button" data-view="spain" aria-pressed="true">${plain('map.spain')}</button></div>
    <figure class="screen">${img('map-world', 1232, 610, 'map.altWorld', ' data-img="world" hidden').replace('<img ', '<img ')}${img('map-spain', 1232, 610, 'map.altSpain', ' data-img="spain"')}</figure>
  </div>
</section>

<section class="phases">
  <div class="wrap">
    <div class="text center"><h2>${plain('phases.title')}</h2><p>${plain('phases.text')}</p></div>
    <div class="track">
      ${leg('dep', 'phases.departing', ['gate', 'pushback', 'taxiOut', 'takeoff'])}
      ${leg('enr', 'phases.enroute', ['climb', 'cruise', 'descent'])}
      ${leg('arr', 'phases.arriving', ['approach', 'landing', 'taxiIn', 'completed'])}
    </div>
    <figure class="screen">${img('phases', 1280, 664, 'phases.alt', lazy)}</figure>
  </div>
</section>

<section class="journey">
  <div class="wrap feature">
    <div class="media duo">
      <figure class="screen">${img('journey', 1280, 662, 'journey.alt', lazy)}</figure>
      <figure class="phone">${img('phone-journey', 692, 1498, 'journey.altPhone', lazy)}</figure>
    </div>
    <div class="text">
      <h2>${plain('journey.title')}</h2><p>${plain('journey.text')}</p>
      <ul><li>${plain('journey.p1')}</li><li>${plain('journey.p2')}</li><li>${plain('journey.p3')}</li></ul>
    </div>
  </div>
</section>

<section class="anywhere wrap">
  <figure class="phone">${img('phone-map', 692, 1498, 'anywhere.altPhone', lazy)}</figure>
  <div>
    <h2>${plain('anywhere.title')}</h2>
    <dl><dt>${plain('anywhere.screens.title')}</dt><dd>${plain('anywhere.screens.text')}</dd><dt>${plain('anywhere.languages.title')}</dt><dd>${plain('anywhere.languages.text')}</dd><dt>${plain('anywhere.freshness.title')}</dt><dd>${plain('anywhere.freshness.text')}</dd></dl>
  </div>
</section>

${releaseSection}
<section class="end wrap">
  <img src="/img/logo-emblem.svg" alt="" width="112" height="112">
  <h2>${plain('end.title')}</h2><p>${plain('end.text')}</p>
  <a class="btn" href="${esc(config.appUrl)}">${plain('nav.openMap')}</a>
</section>
</main>
<footer>
  <div class="wrap">
    <div><strong>${plain('credits.title')}</strong>
      <p>${plain('credits.maps')} ${link(c.openfreemap)}, ${link(c.openmaptiles)}, ${link(c.osm)}</p>
      <p>${t('credits.data', { opensky: link(c.opensky), flyitalyadsb: link(c.flyitalyadsb), airlabs: link(c.airlabs) })}</p></div>
    <p>${plain('credits.coverage')}</p>
    <p class="links"><a href="mailto:${esc(config.feedbackEmail)}">${plain('footer.feedback')}</a><a href="${esc(config.kofiUrl)}">${plain('footer.support')}</a><a href="${esc(config.xUrl)}">@flights_dash</a></p>
    <p>${t('footer.copyright', { year })}</p>
  </div>
</footer>
<script>${scripts}</script>
</body>
</html>
`
}
