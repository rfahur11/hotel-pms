const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatCurrencyIDR(amount: number): string {
  return idrFormatter.format(amount);
}

export function addDaysIso(baseIso: string, days: number): string {
  const date = new Date(`${baseIso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getDefaultStayDates(): { checkIn: string; checkOut: string } {
  const today = new Date().toISOString().slice(0, 10);
  return {
    checkIn: addDaysIso(today, 1),
    checkOut: addDaysIso(today, 3),
  };
}
