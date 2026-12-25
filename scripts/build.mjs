// Static site generator: no dependencies. Reads content/ and src/, writes dist/.
// The build fails when a language lacks a text or a release note.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderPage } from '../src/page.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const config = JSON.parse(await readFile(join(root, 'site.config.json'), 'utf8'))
const fallback = config.fallbackLanguage

const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'))

const locales = {}
for (const { tag } of config.languages) locales[tag] = await readJson(join(root, 'content/locales', `${tag}.json`))

const problems = []
const reference = Object.keys(locales[fallback])
for (const { tag } of config.languages) {
  const keys = new Set(Object.keys(locales[tag]))
  for (const key of reference) if (!keys.has(key) || String(locales[tag][key]).trim() === '') problems.push(`${tag}: missing text "${key}"`)
  for (const key of keys) if (!(key in locales[fallback])) problems.push(`${tag}: unknown text "${key}"`)
}

const releases = []
const releaseDir = join(root, 'content/releases')
if (existsSync(releaseDir)) {
  for (const file of (await readdir(releaseDir)).filter((name) => name.endsWith('.json'))) {
    const release = await readJson(join(releaseDir, file))
    if (!release.version || !/^\d{4}-\d{2}-\d{2}$/.test(release.date ?? '')) problems.push(`${file}: needs "version" and "date" (YYYY-MM-DD)`)
    for (const { tag } of config.languages) {
      const notes = release.notes?.[tag]
      if (!Array.isArray(notes) || notes.length === 0) problems.push(`${file}: no notes for ${tag}`)
    }
    releases.push(release)
  }
  releases.sort((a, b) => String(b.date).localeCompare(String(a.date)))
}

if (problems.length) {
  console.error(`Build failed:\n${problems.map((p) => `  - ${p}`).join('\n')}`)
  process.exit(1)
}

await rm(dist, { recursive: true, force: true })
await mkdir(dist, { recursive: true })
await cp(join(root, 'public'), dist, { recursive: true })
await cp(join(root, 'src/site.css'), join(dist, 'site.css'))

for (const language of config.languages) {
  const html = renderPage({ config, language, texts: locales[language.tag], releases })
  const dir = join(dist, language.path)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'index.html'), html)
}

const url = (language) => `${config.origin}/${language.path ? `${language.path}/` : ''}`
const alternates = config.languages.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.tag}" href="${url(l)}"/>`)
alternates.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${url(config.languages[0])}"/>`)
const lastmod = new Date().toISOString().slice(0, 10)
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...config.languages.map((l) => `  <url>\n    <loc>${url(l)}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alternates.join('\n')}\n  </url>`),
  '</urlset>',
  '',
].join('\n')
await writeFile(join(dist, 'sitemap.xml'), sitemap)
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${config.origin}/sitemap.xml\n`)
await writeFile(join(dist, 'CNAME'), `${new URL(config.origin).hostname}\n`)
await writeFile(join(dist, '404.html'), renderPage({ config, language: config.languages[0], texts: locales[fallback], releases, notFound: true }))

console.log(`Built ${config.languages.length} languages, ${releases.length} releases into dist/`)
