import { DateTime } from 'luxon'

// The API speaks UTC instants (ISO-8601, "...Z"). Only the display is converted to Africa/Tunis.
export const TZ = 'Africa/Tunis'

const at = (iso: string) => DateTime.fromISO(iso, { zone: 'utc' }).setZone(TZ).setLocale('fr')

export const fmtDate = (iso: string) => at(iso).toFormat('cccc d LLLL yyyy')
export const fmtDateShort = (iso: string) => at(iso).toFormat('ccc d LLL')
export const fmtTime = (iso: string) => at(iso).toFormat('HH:mm')
export const fmtDateTime = (iso: string) => `${fmtDate(iso)} à ${fmtTime(iso)}`
export const dayKey = (iso: string) => at(iso).toFormat('yyyy-MM-dd')
export const dayParts = (iso: string) => ({ dow: at(iso).toFormat('ccc'), day: at(iso).toFormat('d'), month: at(iso).toFormat('LLL') })
export const isPast = (iso: string) => DateTime.fromISO(iso).toMillis() < Date.now()

/** "2026-12-10" + "09:00" interpreted in Tunis time -> UTC ISO string for the API. */
export function tunisToIso(date: string, time: string): string {
  return DateTime.fromISO(`${date}T${time}`, { zone: TZ }).toUTC().toISO({ suppressMilliseconds: true })!
}

export const nowIso = () => DateTime.utc().toISO({ suppressMilliseconds: true })!
export const inDaysIso = (d: number) => DateTime.utc().plus({ days: d }).toISO({ suppressMilliseconds: true })!
export const todayTunis = () => DateTime.now().setZone(TZ).toFormat('yyyy-MM-dd')
