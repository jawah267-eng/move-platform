const nf = new Intl.NumberFormat('en-US')

export const money = (n: number) => `${nf.format(n)} وحدة`

export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat('ar-SY-u-nu-latn', { day: 'numeric', month: 'long' }).format(
    new Date(iso),
  )

export const fmtDateTime = (iso: string) =>
  new Intl.DateTimeFormat('ar-SY-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso))

export const fmtToday = () =>
  new Intl.DateTimeFormat('ar-SY-u-nu-latn', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())

/** Number of rental days between two date-input values. Same-day rentals count as one day. */
export function rentalDays(from: string, to: string): number {
  if (!from || !to) return 1

  const [fromYear, fromMonth, fromDay] = from.split('-').map(Number)
  const [toYear, toMonth, toDay] = to.split('-').map(Number)
  const start = new Date(fromYear, fromMonth - 1, fromDay).getTime()
  const end = new Date(toYear, toMonth - 1, toDay).getTime()

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 1
  return Math.max(1, Math.ceil((end - start) / 86_400_000))
}

export function remaining(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return 'انتهى الموعد'
  const hours = Math.floor(ms / 3_600_000)
  const days = Math.floor(hours / 24)
  return days > 0 ? `باقي ${days} يوم و${hours % 24} ساعة` : `باقي ${hours} ساعة`
}
