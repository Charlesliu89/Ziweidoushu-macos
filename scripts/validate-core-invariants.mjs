import assert from 'node:assert/strict'
import {
  buildZiweiJson,
  getStemSihuaLabels,
  hourToShichen,
  hourToTimeIndex,
  resolveBirthTime,
} from '../dist/index.js'

const expectedPalaceNames = new Set([
  '命宫',
  '兄弟宫',
  '夫妻宫',
  '子女宫',
  '财帛宫',
  '疾厄宫',
  '迁移宫',
  '交友宫',
  '官禄宫',
  '田宅宫',
  '福德宫',
  '父母宫',
])

const expectedSoulMasterByBranch = {
  子: '贪狼',
  丑: '巨门',
  寅: '禄存',
  卯: '文曲',
  辰: '廉贞',
  巳: '武曲',
  午: '破军',
  未: '武曲',
  申: '廉贞',
  酉: '文曲',
  戌: '禄存',
  亥: '巨门',
}

const hourCases = [
  [0, 0, 0, '子时'],
  [1, 0, 1, '丑时'],
  [2, 59, 1, '丑时'],
  [21, 0, 11, '亥时'],
  [22, 59, 11, '亥时'],
  [23, 0, 12, '子时'],
  [23, 59, 12, '子时'],
]

for (const [hour, minute, expectedIndex, expectedShichen] of hourCases) {
  assert.equal(hourToTimeIndex(hour, minute), expectedIndex, `time index ${hour}:${minute}`)
  assert.equal(hourToShichen(hour, minute), expectedShichen, `shichen ${hour}:${minute}`)
}

assert.throws(() => hourToTimeIndex(-1), RangeError)
assert.throws(() => hourToTimeIndex(24), RangeError)
assert.throws(() => hourToTimeIndex(1.5), RangeError)
assert.throws(() => hourToTimeIndex(1, Number.NaN), RangeError)
assert.throws(() => hourToTimeIndex(12, 60), RangeError)
assert.throws(() => hourToTimeIndex(12, 30.5), RangeError)
assert.deepEqual(getStemSihuaLabels('庚'), ['太阳化禄', '武曲化权', '太阴化科', '天同化忌'])

const yanchengTrueSolar = resolveBirthTime({
  year: 1998,
  month: 4,
  day: 26,
  hour: 3,
  minute: 5,
  gender: 'male',
  longitude: 120.15,
  timezoneOffset: 8,
  timeMode: 'trueSolar',
})

assert.equal(yanchengTrueSolar.timeMode, 'trueSolar')
assert.equal(yanchengTrueSolar.clock.display, '1998-04-26 03:05')
assert.equal(yanchengTrueSolar.effective.display, '1998-04-26 03:07')
assert.equal(yanchengTrueSolar.effective.shichen, '寅时')
assert.equal(yanchengTrueSolar.effective.timeIndex, 2)
assert(Math.abs(yanchengTrueSolar.trueSolar.totalCorrectionMinutes - 2.7548) < 0.001)
assert.throws(() => resolveBirthTime({
  year: 1998,
  month: 4,
  day: 26,
  hour: 3,
  minute: 5,
  gender: 'male',
  timeMode: 'trueSolar',
}), RangeError)

const chartCases = [
  {
    name: 'demo-male-midnight',
    birthInfo: { year: 2000, month: 1, day: 1, hour: 0, minute: 0, gender: 'male' },
    targetDate: '2026-01-01',
  },
  {
    name: 'female-late-zi',
    birthInfo: { year: 1988, month: 8, day: 8, hour: 23, minute: 30, gender: 'female' },
    targetDate: '2026-05-27',
  },
  {
    name: 'spring-festival-noon',
    birthInfo: { year: 2024, month: 2, day: 10, hour: 12, minute: 15, gender: 'male' },
    targetDate: '2026-05-27',
  },
]

function allStars(palace) {
  return [...palace.majorStars, ...palace.minorStars, ...palace.adjectiveStars]
}

function assertChartInvariants(document, caseName) {
  assert.equal(document.schemaVersion, 'wenmo-ziwei-json/v1', `${caseName}: schemaVersion`)
  assert.equal(document.engine.package, 'iztro', `${caseName}: engine package`)
  assert.equal(document.palaces.length, 12, `${caseName}: palace count`)
  assert.equal(document.input.timeMode, 'clock', `${caseName}: default time mode`)
  assert.equal(document.input.shichen, document.input.effectiveTime.shichen, `${caseName}: effective shichen`)
  assert.equal(document.input.clockTime.display, document.input.effectiveTime.display, `${caseName}: clock mode time`)

  const indexes = new Set(document.palaces.map((palace) => palace.index))
  assert.deepEqual(indexes, new Set([...Array(12).keys()]), `${caseName}: palace indexes`)

  const displayNames = new Set(document.palaces.map((palace) => palace.displayName))
  assert.deepEqual(displayNames, expectedPalaceNames, `${caseName}: display names`)
  assert(!displayNames.has('仆役宫'), `${caseName}: uses 交友宫, not 仆役宫`)
  assert.equal(document.palaces.filter((palace) => palace.isOriginalPalace).length, 1, `${caseName}: original palace`)
  assert.equal(document.palaces.filter((palace) => palace.isBodyPalace).length, 1, `${caseName}: body palace`)
  assert.equal(document.natal.birthYearSihua.length, 4, `${caseName}: birth year sihua`)
  assert.equal(
    document.natal.soulMaster,
    expectedSoulMasterByBranch[document.natal.soulPalaceBranch],
    `${caseName}: soul master`,
  )

  for (const palace of document.palaces) {
    assert(palace.displayName.endsWith('宫'), `${caseName}: palace title suffix`)
    assert.equal(typeof palace.heavenlyStem, 'string', `${caseName}: palace heavenlyStem`)
    assert.equal(typeof palace.earthlyBranch, 'string', `${caseName}: palace earthlyBranch`)

    assert(allStars(palace).length > 0, `${caseName}: stars in ${palace.displayName}`)

    const starNames = new Set(allStars(palace).map((star) => star.name))
    for (const [starName, marks] of Object.entries(palace.wenmo.marks)) {
      assert(starNames.has(starName), `${caseName}: mark references existing star ${starName}`)
      for (const mark of marks) {
        assert(['birth', 'self', 'incoming'].includes(mark.kind), `${caseName}: mark kind`)
        assert(['禄', '权', '科', '忌'].includes(mark.sihua), `${caseName}: mark sihua`)
        assert(/^(生年[禄权科忌]|[↓↑][禄权科忌])$/.test(mark.label), `${caseName}: mark label ${mark.label}`)
      }
    }

    for (const star of allStars(palace)) {
      if (star.mutagen) {
        assert.equal(star.mutagenLabel, `化${star.mutagen}`, `${caseName}: mutagen label`)
      }
    }
  }

  assert(document.horoscope, `${caseName}: horoscope`)
  assert(['大限', '童限'].includes(document.horoscope.decadal.name), `${caseName}: decadal scope`)
  assert.equal(document.horoscope.yearly.name, '流年', `${caseName}: yearly scope`)
  assert.equal(document.horoscope.monthly.name, '流月', `${caseName}: monthly scope`)
  assert.equal(document.layers.original.name, '原局', `${caseName}: original layer`)
  assert.equal(document.layers.original.palaces.length, 12, `${caseName}: original layer palace count`)

  for (const scopeName of ['decadal', 'age', 'yearly', 'monthly', 'daily', 'hourly']) {
    const scope = document.horoscope[scopeName]
    assert.equal(
      scope.palaceName,
      document.palaces[scope.index].displayName,
      `${caseName}: ${scopeName} natal palaceName`,
    )
  }

  for (const [layerName, displayName] of Object.entries({ decadal: '大限', yearly: '流年', monthly: '流月' })) {
    const layer = document.layers[layerName]
    const scope = document.horoscope[layerName]
    assert(layer, `${caseName}: ${layerName} layer`)
    assert.equal(layer.name, displayName, `${caseName}: ${layerName} layer name`)
    assert.equal(layer.targetDate, document.horoscope.targetDate, `${caseName}: ${layerName} target date`)
    assert.equal(layer.scope.index, scope.index, `${caseName}: ${layerName} scope index`)
    assert.equal(layer.scope.palaceName, scope.palaceName, `${caseName}: ${layerName} scope palace`)
    assert.equal(layer.palaces.length, 12, `${caseName}: ${layerName} palace count`)

    for (const palace of layer.palaces) {
      assert(Array.isArray(palace.layerStars), `${caseName}: ${layerName} layer stars`)
    }
  }
}

for (const item of chartCases) {
  const document = buildZiweiJson(item.birthInfo, { targetDate: item.targetDate })
  assertChartInvariants(document, item.name)
  console.log(`${item.name}: core invariants passed`)
}

console.log('core invariant validation passed')
