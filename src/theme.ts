export const C = {
  bg: '#FFF7EC',
  card: '#FFFFFF',
  ink: '#2E2A27',
  soft: '#8A8078',
  line: '#F0E4D4',
  accent: '#FF8A65',
  accentDark: '#E8653E',
  good: '#4CAF7A',
  warn: '#F2A93B',
  bad: '#E5534B',
  ghost: '#8E86B5',
};

export const healthColor = (h: number) => (h >= 60 ? C.good : h >= 30 ? C.warn : C.bad);

const DAYS = ['ne', 'po', 'ut', 'st', 'št', 'pi', 'so'];

export function formatDue(due: number, now: number): string {
  const d = new Date(due);
  const n = new Date(now);
  const time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOf(d) - startOf(n)) / 86_400_000);
  if (diffDays === 0) return `dnes ${time}`;
  if (diffDays === 1) return `zajtra ${time}`;
  if (diffDays === -1) return `včera ${time}`;
  if (diffDays > 1 && diffDays < 7) return `${DAYS[d.getDay()]} ${time}`;
  return `${d.getDate()}. ${d.getMonth() + 1}. ${time}`;
}

export function formatLate(due: number, now: number): string {
  const h = Math.floor((now - due) / 3_600_000);
  if (h < 1) return 'meškáš';
  if (h < 24) return `meškáš ${h} h`;
  const d = Math.floor(h / 24);
  return `meškáš ${d} ${d === 1 ? 'deň' : d < 5 ? 'dni' : 'dní'}`;
}

export function formatAge(bornAt: number, now: number): string {
  const d = Math.floor((now - bornAt) / 86_400_000);
  if (d === 0) return 'narodené dnes';
  return `${d} ${d === 1 ? 'deň' : d < 5 ? 'dni' : 'dní'} na svete`;
}
