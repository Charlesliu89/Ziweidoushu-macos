import { astro } from 'iztro'

astro.config({
  yearDivide: 'normal',
  horoscopeDivide: 'normal',
  ageDivide: 'normal',
  dayDivide: 'forward',
  algorithm: 'zhongzhou',
})

export type Gender = 'male' | 'female'
export type TimeMode = 'clock' | 'trueSolar'
export type FunctionalAstrolabe = ReturnType<typeof astro.bySolar>

export interface BirthInfo {
  year: number
  month: number
  day: number
  hour: number
  minute?: number
  gender: Gender
  isLeapMonth?: boolean
  fixLeap?: boolean
  location?: string
  longitude?: number
  timezoneOffset?: number
  timeMode?: TimeMode
}

export interface ResolvedDateTime {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  isoDate: string
  display: string
  shichen: string
  timeIndex: number
}

export interface TrueSolarTimeAdjustment {
  method: 'longitude-correction-plus-equation-of-time'
  longitude: number
  timezoneOffset: number
  standardMeridian: number
  longitudeCorrectionMinutes: number
  equationOfTimeMinutes: number
  totalCorrectionMinutes: number
}

export interface ResolvedBirthTime {
  timeMode: TimeMode
  clock: ResolvedDateTime
  effective: ResolvedDateTime
  trueSolar?: TrueSolarTimeAdjustment
}

export function hourToTimeIndex(hour: number, minute = 0): number {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new RangeError('hour must be an integer between 0 and 23')
  }

  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new RangeError('minute must be an integer between 0 and 59')
  }

  if (hour === 23) return 12
  if (hour === 0) return 0
  return Math.floor((hour + 1) / 2)
}

const SHICHEN_NAMES = [
  '子',
  '丑',
  '寅',
  '卯',
  '辰',
  '巳',
  '午',
  '未',
  '申',
  '酉',
  '戌',
  '亥',
] as const

function formatDateTime(year: number, month: number, day: number, hour: number, minute: number): string {
  const date = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  return `${date} ${time}`
}

function toUtcDateTime(date: Date): Pick<ResolvedDateTime, 'year' | 'month' | 'day' | 'hour' | 'minute'> {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
  }
}

function toResolvedDateTime(
  value: Pick<ResolvedDateTime, 'year' | 'month' | 'day' | 'hour' | 'minute'>,
): ResolvedDateTime {
  const timeIndex = hourToTimeIndex(value.hour, value.minute)
  return {
    ...value,
    isoDate: formatDateTime(value.year, value.month, value.day, value.hour, value.minute),
    display: formatDateTime(value.year, value.month, value.day, value.hour, value.minute),
    shichen: hourToShichen(value.hour, value.minute),
    timeIndex,
  }
}

function toValidUtcDate(year: number, month: number, day: number, hour: number, minute: number): Date {
  hourToTimeIndex(hour, minute)
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute))

  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() + 1 !== month
    || date.getUTCDate() !== day
    || date.getUTCHours() !== hour
    || date.getUTCMinutes() !== minute
  ) {
    throw new RangeError('birth date and time must form a valid calendar date')
  }

  return date
}

function dayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1)
  const current = Date.UTC(year, month - 1, day)
  return Math.floor((current - start) / 86_400_000) + 1
}

function equationOfTimeMinutes(year: number, month: number, day: number, hour: number, minute: number): number {
  const gamma = (2 * Math.PI / 365) * (
    dayOfYear(year, month, day) - 1 + ((hour + minute / 60) - 12) / 24
  )

  return 229.18 * (
    0.000075
    + 0.001868 * Math.cos(gamma)
    - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma)
    - 0.040849 * Math.sin(2 * gamma)
  )
}

function normalizeTimeMode(value: TimeMode | undefined): TimeMode {
  if (value === undefined) return 'clock'
  if (value === 'clock' || value === 'trueSolar') return value
  throw new RangeError('timeMode must be "clock" or "trueSolar"')
}

function normalizeTimezoneOffset(value: number | undefined): number {
  if (value === undefined) return 8
  if (!Number.isFinite(value) || value < -12 || value > 14) {
    throw new RangeError('timezoneOffset must be a number between -12 and 14')
  }
  return value
}

function normalizeLongitude(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value) || value < -180 || value > 180) {
    throw new RangeError('longitude is required for true solar time and must be between -180 and 180')
  }
  return value
}

export function resolveBirthTime(info: BirthInfo): ResolvedBirthTime {
  const minute = info.minute ?? 0
  const clockDate = toValidUtcDate(info.year, info.month, info.day, info.hour, minute)
  const clock = toResolvedDateTime(toUtcDateTime(clockDate))
  const timeMode = normalizeTimeMode(info.timeMode)

  if (timeMode === 'clock') {
    return {
      timeMode,
      clock,
      effective: clock,
    }
  }

  const longitude = normalizeLongitude(info.longitude)
  const timezoneOffset = normalizeTimezoneOffset(info.timezoneOffset)
  const standardMeridian = timezoneOffset * 15
  const longitudeCorrectionMinutes = (longitude - standardMeridian) * 4
  const equationOfTime = equationOfTimeMinutes(info.year, info.month, info.day, info.hour, minute)
  const totalCorrectionMinutes = longitudeCorrectionMinutes + equationOfTime
  const adjustedDate = new Date(clockDate.getTime() + totalCorrectionMinutes * 60_000)

  return {
    timeMode,
    clock,
    effective: toResolvedDateTime(toUtcDateTime(adjustedDate)),
    trueSolar: {
      method: 'longitude-correction-plus-equation-of-time',
      longitude,
      timezoneOffset,
      standardMeridian,
      longitudeCorrectionMinutes,
      equationOfTimeMinutes: equationOfTime,
      totalCorrectionMinutes,
    },
  }
}

export function generateChart(info: BirthInfo, resolvedTime = resolveBirthTime(info)): FunctionalAstrolabe {
  const { year, month, day, hour, minute } = resolvedTime.effective
  const { gender, fixLeap = true } = info
  const dateStr = `${year}-${month}-${day}`
  const timeIndex = hourToTimeIndex(hour, minute)
  const genderName = gender === 'male' ? '男' : '女'

  return astro.bySolar(dateStr, timeIndex, genderName, fixLeap, 'zh-CN')
}

export function hourToShichen(hour: number, minute = 0): string {
  const index = hourToTimeIndex(hour, minute)
  const normalizedIndex = index === 12 ? 0 : index
  return `${SHICHEN_NAMES[normalizedIndex]}时`
}
