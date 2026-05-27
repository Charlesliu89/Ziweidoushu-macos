import {
  generateChart,
  resolveBirthTime,
  type BirthInfo,
  type FunctionalAstrolabe,
  type ResolvedBirthTime,
  type TimeMode,
  type TrueSolarTimeAdjustment,
} from './astro.js'
import {
  buildWenmoPalaceDecorations,
  getStemSihuaLabels,
  getWenmoPalaceTitle,
  summarizeWenmoHoroscope,
  toFullSihuaName,
  type WenmoPalaceDecoration,
  type WenmoStarMark,
} from './wenmo-rules.js'

interface StarRecord {
  name: unknown
  type?: unknown
  scope?: unknown
  brightness?: unknown
  mutagen?: unknown
}

interface DecadalRecord {
  range?: unknown
  heavenlyStem?: unknown
  earthlyBranch?: unknown
}

interface PalaceRecord {
  index: number
  name: unknown
  isBodyPalace: boolean
  isOriginalPalace: boolean
  heavenlyStem: unknown
  earthlyBranch: unknown
  majorStars: StarRecord[]
  minorStars: StarRecord[]
  adjectiveStars: StarRecord[]
  changsheng12?: unknown
  boshi12?: unknown
  jiangqian12?: unknown
  suiqian12?: unknown
  decadal?: DecadalRecord
  ages?: unknown
}

interface HoroscopeScopeRecord {
  index: number
  nominalAge?: number
  name: unknown
  heavenlyStem: unknown
  earthlyBranch: unknown
  palaceNames: unknown[]
  mutagen: unknown[]
  stars?: StarRecord[][]
}

interface HoroscopeRecord {
  lunarDate: unknown
  solarDate: unknown
  decadal: HoroscopeScopeRecord
  age: HoroscopeScopeRecord
  yearly: HoroscopeScopeRecord
  monthly: HoroscopeScopeRecord
  daily: HoroscopeScopeRecord
  hourly: HoroscopeScopeRecord
}

const SOUL_MASTER_BY_BRANCH: Record<string, string> = {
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

export interface ZiweiJsonOptions {
  targetDate?: string | Date
}

export interface ZiweiJsonDocument {
  schemaVersion: string
  generatedAt: string
  engine: {
    name: string
    package: string
    ruleProfile: string
    config: Record<string, string>
  }
  input: BirthInfo & {
    timeMode: TimeMode
    shichen: string
    clockTime: ResolvedBirthTime['clock']
    effectiveTime: ResolvedBirthTime['effective']
    trueSolar?: TrueSolarTimeAdjustment
  }
  natal: {
    gender: string
    solarDate: string
    lunarDate: string
    chineseDate: string
    rawDates: unknown
    time: string
    timeRange: string
    sign: string
    zodiac: string
    fiveElementsClass: string
    bodyPalaceBranch: string
    soulPalaceBranch: string
    bodyMaster: string
    soulMaster: string
    birthYearSihua: string[]
  }
  palaces: PalaceJson[]
  layers: ChartLayersJson
  horoscope?: HoroscopeJson
}

export interface PalaceJson {
  index: number
  name: string
  displayName: string
  heavenlyStem: string
  earthlyBranch: string
  isBodyPalace: boolean
  isOriginalPalace: boolean
  majorStars: StarJson[]
  minorStars: StarJson[]
  adjectiveStars: StarJson[]
  shensha: {
    changsheng12?: string
    boshi12?: string
    jiangqian12?: string
    suiqian12?: string
  }
  decadal?: {
    range?: unknown
    startYear?: number
    endYear?: number
    heavenlyStem?: string
    earthlyBranch?: string
  }
  ages?: unknown
  wenmo: {
    marks: Record<string, WenmoStarMark[]>
    outgoing: WenmoPalaceDecoration['outgoing']
  }
}

export interface StarJson {
  name: string
  type?: string
  scope?: string
  brightness?: string
  mutagen?: string
  mutagenLabel?: string
  marks: WenmoStarMark[]
}

export interface HoroscopeJson {
  targetDate: string
  lunarDate: string
  solarDate: string
  wenmoSummary: ReturnType<typeof summarizeWenmoHoroscope>
  decadal: HoroscopeScopeJson
  age: HoroscopeScopeJson
  yearly: HoroscopeScopeJson
  monthly: HoroscopeScopeJson
  daily: HoroscopeScopeJson
  hourly: HoroscopeScopeJson
}

export interface HoroscopeScopeJson {
  index: number
  nominalAge?: number
  name: string
  heavenlyStem: string
  earthlyBranch: string
  palaceName: string
  palaceNames: string[]
  mutagens: string[]
  starsByPalace?: StarJson[][]
}

export interface ChartLayersJson {
  original: ChartLayerJson
  decadal?: ChartLayerJson
  yearly?: ChartLayerJson
  monthly?: ChartLayerJson
}

export interface ChartLayerJson {
  key: 'original' | 'decadal' | 'yearly' | 'monthly'
  name: '原局' | '大限' | '流年' | '流月'
  targetDate?: string
  scope?: HoroscopeScopeJson
  palaces: LayerPalaceJson[]
}

export interface LayerPalaceJson extends PalaceJson {
  layerStars: StarJson[]
}

function stringValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  return value.length > 0 ? value : undefined
}

function serializeStar(star: StarRecord, marks: WenmoStarMark[] = []): StarJson {
  const mutagen = stringValue(star.mutagen)
  return {
    name: String(star.name),
    type: stringValue(star.type),
    scope: stringValue(star.scope),
    brightness: stringValue(star.brightness),
    mutagen,
    mutagenLabel: mutagen ? toFullSihuaName(mutagen) : undefined,
    marks,
  }
}

function serializeStars(stars: StarRecord[], decoration?: WenmoPalaceDecoration): StarJson[] {
  return stars.map((star) => serializeStar(star, decoration?.starMarks[String(star.name)] ?? []))
}

function numberRange(value: unknown): [number, number] | undefined {
  if (!Array.isArray(value) || value.length < 2) return undefined
  const start = Number(value[0])
  const end = Number(value[1])
  return Number.isFinite(start) && Number.isFinite(end) ? [start, end] : undefined
}

function serializePalace(
  palace: PalaceRecord,
  decoration: WenmoPalaceDecoration | undefined,
  birthYear: number,
): PalaceJson {
  const decadalRange = numberRange(palace.decadal?.range)
  const name = String(palace.name)

  return {
    index: palace.index,
    name,
    displayName: decoration?.displayName ?? getWenmoPalaceTitle(name),
    heavenlyStem: String(palace.heavenlyStem),
    earthlyBranch: String(palace.earthlyBranch),
    isBodyPalace: palace.isBodyPalace,
    isOriginalPalace: palace.isOriginalPalace,
    majorStars: serializeStars(palace.majorStars, decoration),
    minorStars: serializeStars(palace.minorStars, decoration),
    adjectiveStars: serializeStars(palace.adjectiveStars),
    shensha: {
      changsheng12: stringValue(palace.changsheng12),
      boshi12: stringValue(palace.boshi12),
      jiangqian12: stringValue(palace.jiangqian12),
      suiqian12: stringValue(palace.suiqian12),
    },
    decadal: {
      range: palace.decadal?.range,
      startYear: decadalRange ? birthYear + decadalRange[0] - 1 : undefined,
      endYear: decadalRange ? birthYear + decadalRange[1] - 1 : undefined,
      heavenlyStem: stringValue(palace.decadal?.heavenlyStem),
      earthlyBranch: stringValue(palace.decadal?.earthlyBranch),
    },
    ages: palace.ages,
    wenmo: {
      marks: decoration?.starMarks ?? {},
      outgoing: decoration?.outgoing ?? [],
    },
  }
}

function serializeStarsByPalace(stars?: StarRecord[][]): StarJson[][] | undefined {
  return stars?.map((items) => items.map((star) => serializeStar(star)))
}

function getNatalPalaceNameByIndex(chart: FunctionalAstrolabe, index: number): string {
  const palace = (chart.palaces as PalaceRecord[])[index]
  return getWenmoPalaceTitle(String(palace?.name ?? ''))
}

function serializeHoroscopeScope(chart: FunctionalAstrolabe, scope: HoroscopeScopeRecord): HoroscopeScopeJson {
  return {
    index: scope.index,
    nominalAge: scope.nominalAge,
    name: String(scope.name),
    heavenlyStem: String(scope.heavenlyStem),
    earthlyBranch: String(scope.earthlyBranch),
    palaceName: getNatalPalaceNameByIndex(chart, scope.index),
    palaceNames: scope.palaceNames.map((name) => getWenmoPalaceTitle(String(name))),
    mutagens: scope.mutagen.map((item) => String(item)),
    starsByPalace: serializeStarsByPalace(scope.stars),
  }
}

function serializeHoroscope(chart: FunctionalAstrolabe, targetDate: string | Date): HoroscopeJson {
  const horoscope = chart.horoscope(targetDate) as HoroscopeRecord
  const targetDateString = targetDate instanceof Date ? targetDate.toISOString() : targetDate

  return {
    targetDate: targetDateString,
    lunarDate: String(horoscope.lunarDate),
    solarDate: String(horoscope.solarDate),
    wenmoSummary: summarizeWenmoHoroscope(chart, targetDate),
    decadal: serializeHoroscopeScope(chart, horoscope.decadal),
    age: serializeHoroscopeScope(chart, horoscope.age),
    yearly: serializeHoroscopeScope(chart, horoscope.yearly),
    monthly: serializeHoroscopeScope(chart, horoscope.monthly),
    daily: serializeHoroscopeScope(chart, horoscope.daily),
    hourly: serializeHoroscopeScope(chart, horoscope.hourly),
  }
}

function buildLayerPalaces(palaces: PalaceJson[], scope?: HoroscopeScopeJson): LayerPalaceJson[] {
  return palaces.map((palace) => ({
    ...palace,
    layerStars: scope?.starsByPalace?.[palace.index] ?? [],
  }))
}

function buildChartLayers(palaces: PalaceJson[], horoscope?: HoroscopeJson): ChartLayersJson {
  const layers: ChartLayersJson = {
    original: {
      key: 'original',
      name: '原局',
      palaces: buildLayerPalaces(palaces),
    },
  }

  if (!horoscope) return layers

  return {
    ...layers,
    decadal: {
      key: 'decadal',
      name: '大限',
      targetDate: horoscope.targetDate,
      scope: horoscope.decadal,
      palaces: buildLayerPalaces(palaces, horoscope.decadal),
    },
    yearly: {
      key: 'yearly',
      name: '流年',
      targetDate: horoscope.targetDate,
      scope: horoscope.yearly,
      palaces: buildLayerPalaces(palaces, horoscope.yearly),
    },
    monthly: {
      key: 'monthly',
      name: '流月',
      targetDate: horoscope.targetDate,
      scope: horoscope.monthly,
      palaces: buildLayerPalaces(palaces, horoscope.monthly),
    },
  }
}

export function buildZiweiJson(info: BirthInfo, options: ZiweiJsonOptions = {}): ZiweiJsonDocument {
  const resolvedTime = resolveBirthTime(info)
  const chart = generateChart(info, resolvedTime)
  const decorations = buildWenmoPalaceDecorations(chart)
  const decorationByIndex = new Map(decorations.map((item) => [item.palaceIndex, item]))
  const birthYearStem = String(chart.rawDates.chineseDate.yearly[0])
  const soulPalaceBranch = String(chart.earthlyBranchOfSoulPalace)
  const palaces = (chart.palaces as PalaceRecord[]).map((palace) => (
    serializePalace(palace, decorationByIndex.get(palace.index), resolvedTime.effective.year)
  ))
  const horoscope = options.targetDate ? serializeHoroscope(chart, options.targetDate) : undefined

  return {
    schemaVersion: 'wenmo-ziwei-json/v1',
    generatedAt: new Date().toISOString(),
    engine: {
      name: 'Wenmo Ziwei JSON',
      package: 'iztro',
      ruleProfile: 'zhongzhou + wenmo-compatible decorations',
      config: {
        yearDivide: 'normal',
        horoscopeDivide: 'normal',
        ageDivide: 'normal',
        dayDivide: 'forward',
        algorithm: 'zhongzhou',
      },
    },
    input: {
      ...info,
      minute: info.minute ?? 0,
      timeMode: resolvedTime.timeMode,
      shichen: resolvedTime.effective.shichen,
      clockTime: resolvedTime.clock,
      effectiveTime: resolvedTime.effective,
      trueSolar: resolvedTime.trueSolar,
    },
    natal: {
      gender: String(chart.gender),
      solarDate: String(chart.solarDate),
      lunarDate: String(chart.lunarDate),
      chineseDate: String(chart.chineseDate),
      rawDates: chart.rawDates,
      time: String(chart.time),
      timeRange: String(chart.timeRange),
      sign: String(chart.sign),
      zodiac: String(chart.zodiac),
      fiveElementsClass: String(chart.fiveElementsClass),
      bodyPalaceBranch: String(chart.earthlyBranchOfBodyPalace),
      soulPalaceBranch,
      bodyMaster: String(chart.body),
      soulMaster: SOUL_MASTER_BY_BRANCH[soulPalaceBranch] ?? String(chart.soul),
      birthYearSihua: getStemSihuaLabels(birthYearStem),
    },
    palaces,
    layers: buildChartLayers(palaces, horoscope),
    horoscope,
  }
}
