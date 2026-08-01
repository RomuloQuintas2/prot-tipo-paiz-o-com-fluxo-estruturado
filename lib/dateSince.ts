const DAY = 24 * 60 * 60 * 1000;

export function daysAndYearsSince(birthDate: string, now: number): { days: number; years: number } {
  if (!birthDate) return { days: 0, years: 0 };
  const bd = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(bd.getTime())) return { days: 0, years: 0 };

  const days = Math.max(0, Math.floor((now - bd.getTime()) / DAY));

  const nowD = new Date(now);
  let years = nowD.getFullYear() - bd.getFullYear();
  const m = nowD.getMonth() - bd.getMonth();
  if (m < 0 || (m === 0 && nowD.getDate() < bd.getDate())) years--;
  years = Math.max(0, years);

  return { days, years };
}

const DIACRITICS_RE = new RegExp("[\\u0300-\\u036f]", "g");

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFD")
      .replace(DIACRITICS_RE, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "seu-pai"
  );
}
