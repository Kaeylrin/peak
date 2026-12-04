import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// Check the shipped stylesheet, not the development source: an optimizer can
// collapse prefixed aliases and accidentally remove the standard declaration.
const directory = process.argv[2] ?? 'dist/assets'
const css = readdirSync(directory).filter(file => file.endsWith('.css'))
  .map(file => readFileSync(join(directory, file), 'utf8')).join('\n')
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
const normalize = selector => selector.trim().replaceAll('::', ':')
for (const selector of ['.glass', '.overlay::backdrop', '.sheet', '.pill-nav', '.mobile-menu', '.focus-music-dock', '.music-panel', '.toast']) {
  const retainsBlur = rules.some(([, selectors, declarations]) => {
    if (!selectors.split(',').map(normalize).includes(normalize(selector))) return false
    const standard = declarations.match(/(?:^|;)\s*backdrop-filter\s*:\s*([^;]+)/)?.[1]
    return standard?.includes('blur(')
  })
  assert.ok(retainsBlur, 'Production CSS lost the standard backdrop-filter blur for ' + selector)
}
console.log('Production CSS check passed: glass and modal blur declarations retained.')
