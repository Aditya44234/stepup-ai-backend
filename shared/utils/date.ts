export function minutesFromNow(minutes: number): Date {
  return new Date(Date.now() + minutes * 60_000);
}

export function isPast(date: Date): boolean {
  return date.getTime() < Date.now();
}
