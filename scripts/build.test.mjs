import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function sandbox() {
  const dir = await mkdtemp(join(tmpdir(), 'fd-site-'))
  for (const name of ['scripts', 'src', 'content', 'public', 'site.config.json', 'package.json']) await cp(join(root, name), join(dir, name), { recursive: true })
  return dir
}
const build = (dir) => spawnSync('node', ['scripts/build.mjs'], { cwd: dir, encoding: 'utf8' })

test('builds one page per language with canonical and hreflang', async () => {
  const dir = await sandbox()
  try {
    const result = build(dir)
    assert.equal(result.status, 0, result.stderr)
    for (const [path, lang] of [['index.html', 'en'], ['es/index.html', 'es'], ['fr/index.html', 'fr'], ['de/index.html', 'de'], ['it/index.html', 'it'], ['pt/index.html', 'pt'], ['ja/index.html', 'ja'], ['zh/index.html', 'zh-Hans']]) {
      const html = await readFile(join(dir, 'dist', path), 'utf8')
      assert.match(html, new RegExp(`<html lang="${lang}">`))
      assert.match(html, /rel="canonical"/)
      assert.match(html, /hreflang="x-default"/)
    }
    const sitemap = await readFile(join(dir, 'dist/sitemap.xml'), 'utf8')
    assert.match(sitemap, /https:\/\/about\.flights-dashboard\.com\/zh\//)
    assert.match(await readFile(join(dir, 'dist/robots.txt'), 'utf8'), /Sitemap:/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('only the English root redirects by language', async () => {
  const dir = await sandbox()
  try {
    build(dir)
    assert.match(await readFile(join(dir, 'dist/index.html'), 'utf8'), /location\.replace/)
    for (const path of ['es', 'fr', 'de', 'it', 'pt', 'ja', 'zh']) assert.doesNotMatch(await readFile(join(dir, 'dist', path, 'index.html'), 'utf8'), /location\.replace/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('fails when a language misses a text', async () => {
  const dir = await sandbox()
  try {
    const file = join(dir, 'content/locales/fr.json')
    const texts = JSON.parse(await readFile(file, 'utf8'))
    delete texts['hero.title']
    await writeFile(file, JSON.stringify(texts))
    const result = build(dir)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /fr: missing text "hero\.title"/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('shows What\'s new only with releases and requires every language', async () => {
  const dir = await sandbox()
  try {
    build(dir)
    assert.doesNotMatch(await readFile(join(dir, 'dist/index.html'), 'utf8'), /id="news"/)
    const release = { version: '0.28.0', date: '2026-12-01', notes: { en: ['a'], es: ['a'], fr: ['a'], de: ['a'], it: ['a'], pt: ['a'], ja: ['a'] } }
    await writeFile(join(dir, 'content/releases/0.28.0.json'), JSON.stringify(release))
    const failed = build(dir)
    assert.notEqual(failed.status, 0)
    assert.match(failed.stderr, /no notes for zh-Hans/)
    release.notes['zh-Hans'] = ['a']
    await writeFile(join(dir, 'content/releases/0.28.0.json'), JSON.stringify(release))
    assert.equal(build(dir).status, 0)
    assert.match(await readFile(join(dir, 'dist/index.html'), 'utf8'), /id="news"/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
