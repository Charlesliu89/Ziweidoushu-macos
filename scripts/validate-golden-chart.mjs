import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildZiweiJson } from '../dist/index.js'

function readOption(args, name) {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : undefined
}

function normalizeStar(star) {
  return {
    name: star.name,
    type: star.type,
    scope: star.scope,
    brightness: star.brightness,
    mutagen: star.mutagen,
    mutagenLabel: star.mutagenLabel,
    marks: star.marks,
  }
}

function normalizeScope(scope) {
  return {
    index: scope.index,
    nominalAge: scope.nominalAge,
    name: scope.name,
    heavenlyStem: scope.heavenlyStem,
    earthlyBranch: scope.earthlyBranch,
    palaceName: scope.palaceName,
    palaceNames: scope.palaceNames,
    mutagens: scope.mutagens,
  }
}

function normalizeLayer(layer) {
  if (!layer) return undefined

  return {
    key: layer.key,
    name: layer.name,
    targetDate: layer.targetDate,
    scope: layer.scope ? normalizeScope(layer.scope) : undefined,
    palaces: layer.palaces.map((palace) => ({
      index: palace.index,
      displayName: palace.displayName,
      layerStars: palace.layerStars.map(normalizeStar),
    })),
  }
}

function jsonStable(value) {
  return JSON.parse(JSON.stringify(value))
}

function normalizeNatal(natal, strictNatal) {
  if (strictNatal) return jsonStable(natal)

  return {
    gender: natal.gender,
    solarDate: natal.solarDate,
    lunarDate: natal.lunarDate,
    time: natal.time,
    timeRange: natal.timeRange,
    sign: natal.sign,
    zodiac: natal.zodiac,
    fiveElementsClass: natal.fiveElementsClass,
    bodyPalaceBranch: natal.bodyPalaceBranch,
    soulPalaceBranch: natal.soulPalaceBranch,
    bodyMaster: natal.bodyMaster,
    soulMaster: natal.soulMaster,
    birthYearSihua: natal.birthYearSihua,
  }
}

function normalizeDocument(document, options = {}) {
  return {
    schemaVersion: document.schemaVersion,
    engine: document.engine,
    input: jsonStable(document.input),
    natal: normalizeNatal(document.natal, options.strictNatal),
    palaces: document.palaces.map((palace) => ({
      index: palace.index,
      name: palace.name,
      displayName: palace.displayName,
      heavenlyStem: palace.heavenlyStem,
      earthlyBranch: palace.earthlyBranch,
      isBodyPalace: palace.isBodyPalace,
      isOriginalPalace: palace.isOriginalPalace,
      majorStars: palace.majorStars.map(normalizeStar),
      minorStars: palace.minorStars.map(normalizeStar),
      adjectiveStars: palace.adjectiveStars.map(normalizeStar),
      shensha: palace.shensha,
      decadal: palace.decadal,
      ages: palace.ages,
      wenmo: palace.wenmo,
    })),
    horoscope: document.horoscope
      ? {
          targetDate: document.horoscope.targetDate,
          lunarDate: document.horoscope.lunarDate,
          solarDate: document.horoscope.solarDate,
          wenmoSummary: document.horoscope.wenmoSummary,
          decadal: normalizeScope(document.horoscope.decadal),
          age: normalizeScope(document.horoscope.age),
          yearly: normalizeScope(document.horoscope.yearly),
          monthly: normalizeScope(document.horoscope.monthly),
          daily: normalizeScope(document.horoscope.daily),
          hourly: normalizeScope(document.horoscope.hourly),
        }
      : undefined,
    layers: document.layers
      ? {
          original: normalizeLayer(document.layers.original),
          decadal: normalizeLayer(document.layers.decadal),
          yearly: normalizeLayer(document.layers.yearly),
          monthly: normalizeLayer(document.layers.monthly),
        }
      : undefined,
  }
}

const args = process.argv.slice(2)
const fixturePath = resolve(
  readOption(args, '--fixture') ?? process.env.WENMO_GOLDEN_FIXTURE ?? 'output/golden.json',
)
const strictNatal = args.includes('--strict-natal')

if (!existsSync(fixturePath)) {
  console.log(`golden fixture skipped: ${fixturePath} not found`)
  process.exit(0)
}

const golden = JSON.parse(readFileSync(fixturePath, 'utf8'))

if (golden.schemaVersion !== 'wenmo-ziwei-json/v1' || !golden.input) {
  throw new Error(`unsupported golden fixture schema: ${fixturePath}`)
}

const targetDate = golden.horoscope?.targetDate
const birthInfo = Object.fromEntries(
  Object.entries({
    year: golden.input.year,
    month: golden.input.month,
    day: golden.input.day,
    hour: golden.input.hour,
    minute: golden.input.minute,
    gender: golden.input.gender,
    isLeapMonth: golden.input.isLeapMonth,
    fixLeap: golden.input.fixLeap,
    location: golden.input.location,
    longitude: golden.input.longitude,
    timezoneOffset: golden.input.timezoneOffset,
    timeMode: golden.input.timeMode,
  }).filter(([, value]) => value !== undefined),
)

const current = buildZiweiJson(birthInfo, targetDate ? { targetDate } : {})

try {
  assert.deepEqual(
    normalizeDocument(current, { strictNatal }),
    normalizeDocument(golden, { strictNatal }),
  )
} catch {
  throw new Error(
    strictNatal
      ? 'golden fixture mismatch: strict natal fields differ'
      : 'golden fixture mismatch: stable chart fields differ',
  )
}

if (!strictNatal && current.natal.chineseDate !== golden.natal.chineseDate) {
  console.log('golden fixture note: natal chineseDate differs; run with --strict-natal to audit four-pillar fields')
}

console.log(`golden fixture validation passed: ${fixturePath}`)
