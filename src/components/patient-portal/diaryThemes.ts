export interface DiaryThemeConfig {
  id: string;
  nome: string;
  isDark: boolean;
  swatches: [string, string];
  pageBg: string;
  cardClass: string;
  panelClass: string;
  chipIdle: string;
  chipActive: string;
  accentText: string;
  saveButton: string;
  ringColor: string;
  inputClass: string;
  headerBadge: string;
}

export const TEMAS_KIDS: DiaryThemeConfig[] = [
  {
    id: 'safari',
    nome: 'Safári',
    isDark: false,
    swatches: ['#f59e0b', '#fef3c7'],
    pageBg: 'bg-gradient-to-b from-amber-50 via-orange-50 to-amber-100',
    cardClass: 'bg-gradient-to-br from-amber-100 via-orange-50 to-yellow-100 border-amber-300 text-slate-900',
    panelClass: 'bg-white/85 border-amber-200',
    chipIdle: 'bg-white/90 border-amber-200/80 text-slate-700 hover:bg-amber-50',
    chipActive: 'bg-amber-500 border-amber-600 text-white shadow-sm',
    accentText: 'text-amber-700',
    saveButton: 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-amber-500/25',
    ringColor: 'ring-amber-400',
    inputClass: 'bg-white/95 border-amber-300 focus:ring-amber-500 text-slate-900 placeholder-slate-400',
    headerBadge: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  {
    id: 'floresta',
    nome: 'Bosque',
    isDark: false,
    swatches: ['#10b981', '#d1fae5'],
    pageBg: 'bg-gradient-to-b from-emerald-50 via-teal-50 to-emerald-100',
    cardClass: 'bg-gradient-to-br from-emerald-100 via-teal-50 to-green-100 border-emerald-300 text-slate-900',
    panelClass: 'bg-white/85 border-emerald-200',
    chipIdle: 'bg-white/90 border-emerald-200/80 text-slate-700 hover:bg-emerald-50',
    chipActive: 'bg-emerald-600 border-emerald-700 text-white shadow-sm',
    accentText: 'text-emerald-700',
    saveButton: 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-emerald-500/25',
    ringColor: 'ring-emerald-400',
    inputClass: 'bg-white/95 border-emerald-300 focus:ring-emerald-500 text-slate-900 placeholder-slate-400',
    headerBadge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    id: 'galaxia',
    nome: 'Galáxia',
    isDark: false,
    swatches: ['#6366f1', '#e0e7ff'],
    pageBg: 'bg-gradient-to-b from-indigo-100 via-purple-50 to-violet-100',
    cardClass: 'bg-gradient-to-br from-indigo-100 via-purple-100 to-violet-200 border-indigo-300 text-slate-900',
    panelClass: 'bg-white/85 border-indigo-200',
    chipIdle: 'bg-white/90 border-indigo-200/80 text-slate-700 hover:bg-indigo-50',
    chipActive: 'bg-indigo-600 border-indigo-700 text-white shadow-sm',
    accentText: 'text-indigo-700',
    saveButton: 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-indigo-500/25',
    ringColor: 'ring-indigo-400',
    inputClass: 'bg-white/95 border-indigo-300 focus:ring-indigo-500 text-slate-900 placeholder-slate-400',
    headerBadge: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  },
  {
    id: 'reino',
    nome: 'Reino',
    isDark: false,
    swatches: ['#f43f5e', '#ffe4e6'],
    pageBg: 'bg-gradient-to-b from-pink-50 via-rose-50 to-fuchsia-100',
    cardClass: 'bg-gradient-to-br from-pink-100 via-rose-100 to-fuchsia-100 border-pink-300 text-slate-900',
    panelClass: 'bg-white/85 border-pink-200',
    chipIdle: 'bg-white/90 border-pink-200/80 text-slate-700 hover:bg-pink-50',
    chipActive: 'bg-rose-500 border-rose-600 text-white shadow-sm',
    accentText: 'text-rose-700',
    saveButton: 'bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-rose-500/25',
    ringColor: 'ring-rose-400',
    inputClass: 'bg-white/95 border-pink-300 focus:ring-rose-500 text-slate-900 placeholder-slate-400',
    headerBadge: 'bg-pink-100 text-rose-800 border-pink-300',
  },
];

export const TEMAS_TEEN: DiaryThemeConfig[] = [
  {
    id: 'cyberpunk',
    nome: 'Cyber Neon',
    isDark: true,
    swatches: ['#d946ef', '#1e1b4b'],
    pageBg: 'bg-gradient-to-b from-slate-950 via-purple-950 to-slate-950 text-white',
    cardClass: 'bg-gradient-to-br from-slate-950 via-purple-950/90 to-fuchsia-950/80 border-fuchsia-500/50 text-white',
    panelClass: 'bg-white/5 border-fuchsia-500/25',
    chipIdle: 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10',
    chipActive: 'bg-fuchsia-600 border-fuchsia-400 text-white shadow-md shadow-fuchsia-500/20',
    accentText: 'text-fuchsia-300',
    saveButton: 'bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 hover:brightness-110 text-white shadow-fuchsia-500/30',
    ringColor: 'ring-fuchsia-400',
    inputClass: 'bg-slate-900/70 border-fuchsia-500/30 focus:ring-fuchsia-400 text-white placeholder-slate-400',
    headerBadge: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40',
  },
  {
    id: 'synthwave',
    nome: 'Oceano Synth',
    isDark: true,
    swatches: ['#06b6d4', '#0f172a'],
    pageBg: 'bg-gradient-to-b from-slate-950 via-blue-950 to-slate-950 text-white',
    cardClass: 'bg-gradient-to-br from-slate-950 via-blue-950 to-cyan-950 border-cyan-400/50 text-white',
    panelClass: 'bg-white/5 border-cyan-400/25',
    chipIdle: 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10',
    chipActive: 'bg-cyan-600 border-cyan-300 text-white shadow-md shadow-cyan-500/20',
    accentText: 'text-cyan-300',
    saveButton: 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white shadow-cyan-500/30',
    ringColor: 'ring-cyan-400',
    inputClass: 'bg-slate-900/70 border-cyan-500/30 focus:ring-cyan-400 text-white placeholder-slate-400',
    headerBadge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
  },
  {
    id: 'matrix',
    nome: 'Terminal',
    isDark: true,
    swatches: ['#10b981', '#022c22'],
    pageBg: 'bg-gradient-to-b from-black via-emerald-950/70 to-black text-emerald-100',
    cardClass: 'bg-gradient-to-br from-black via-emerald-950/80 to-zinc-950 border-emerald-500/50 text-emerald-100 font-mono',
    panelClass: 'bg-emerald-950/40 border-emerald-500/30',
    chipIdle: 'bg-black/40 border-emerald-500/25 text-emerald-200 hover:bg-emerald-950/60',
    chipActive: 'bg-emerald-600 border-emerald-400 text-white shadow-md shadow-emerald-500/20',
    accentText: 'text-emerald-300',
    saveButton: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white shadow-emerald-500/30',
    ringColor: 'ring-emerald-400',
    inputClass: 'bg-black/60 border-emerald-500/40 focus:ring-emerald-400 text-emerald-100 placeholder-emerald-600',
    headerBadge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  },
  {
    id: 'sunset',
    nome: 'Sunset',
    isDark: true,
    swatches: ['#f97316', '#4c0519'],
    pageBg: 'bg-gradient-to-b from-stone-950 via-rose-950 to-stone-950 text-amber-50',
    cardClass: 'bg-gradient-to-br from-stone-950 via-rose-950/90 to-amber-950/80 border-orange-400/50 text-amber-50',
    panelClass: 'bg-white/5 border-orange-400/25',
    chipIdle: 'bg-white/5 border-white/15 text-amber-100/90 hover:bg-white/10',
    chipActive: 'bg-orange-500 border-amber-300 text-white shadow-md shadow-orange-500/20',
    accentText: 'text-amber-300',
    saveButton: 'bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-110 text-white shadow-orange-500/30',
    ringColor: 'ring-orange-400',
    inputClass: 'bg-stone-900/70 border-orange-400/30 focus:ring-orange-400 text-white placeholder-stone-400',
    headerBadge: 'bg-orange-500/20 text-amber-200 border-orange-400/40',
  },
  {
    id: 'clean_light',
    nome: 'Claro Indie',
    isDark: false,
    swatches: ['#4f46e5', '#eef2ff'],
    pageBg: 'bg-gradient-to-b from-indigo-50 via-slate-50 to-violet-100 text-slate-900',
    cardClass: 'bg-gradient-to-br from-white via-indigo-50/70 to-violet-100/80 border-indigo-200 text-slate-900',
    panelClass: 'bg-white/90 border-indigo-200/80',
    chipIdle: 'bg-white border-slate-200 text-slate-700 hover:bg-indigo-50',
    chipActive: 'bg-indigo-600 border-indigo-700 text-white shadow-sm',
    accentText: 'text-indigo-600',
    saveButton: 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-indigo-500/25',
    ringColor: 'ring-indigo-400',
    inputClass: 'bg-white border-indigo-200 focus:ring-indigo-500 text-slate-900 placeholder-slate-400',
    headerBadge: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  },
];

export const TEMAS_ADULTO: DiaryThemeConfig[] = [
  {
    id: 'zen_sage',
    nome: 'Zen Sálvia',
    isDark: false,
    swatches: ['#0d9488', '#ccfbf1'],
    pageBg: 'bg-gradient-to-b from-emerald-100/70 via-teal-50 to-emerald-50 text-slate-900',
    cardClass: 'bg-gradient-to-br from-emerald-100 via-teal-50 to-white border-teal-300 text-slate-900',
    panelClass: 'bg-white/90 border-teal-200/80',
    chipIdle: 'bg-white border-slate-200 text-slate-700 hover:border-teal-300',
    chipActive: 'bg-teal-600 border-teal-700 text-white shadow-sm',
    accentText: 'text-teal-700',
    saveButton: 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-500/25',
    ringColor: 'ring-teal-500',
    inputClass: 'bg-white border-teal-200 focus:ring-teal-500 text-slate-900 placeholder-slate-400',
    headerBadge: 'bg-teal-100 text-teal-800 border-teal-300',
  },
  {
    id: 'deep_ocean',
    nome: 'Oceano',
    isDark: false,
    swatches: ['#0284c7', '#e0f2fe'],
    pageBg: 'bg-gradient-to-b from-sky-100/80 via-blue-50 to-cyan-50 text-slate-900',
    cardClass: 'bg-gradient-to-br from-sky-100 via-blue-50 to-white border-sky-300 text-slate-900',
    panelClass: 'bg-white/90 border-sky-200/80',
    chipIdle: 'bg-white border-slate-200 text-slate-700 hover:border-sky-300',
    chipActive: 'bg-sky-600 border-sky-700 text-white shadow-sm',
    accentText: 'text-sky-700',
    saveButton: 'bg-sky-600 hover:bg-sky-700 text-white shadow-sky-500/25',
    ringColor: 'ring-sky-500',
    inputClass: 'bg-white border-sky-200 focus:ring-sky-500 text-slate-900 placeholder-slate-400',
    headerBadge: 'bg-sky-100 text-sky-800 border-sky-300',
  },
  {
    id: 'sunset_calm',
    nome: 'Pôr do Sol',
    isDark: false,
    swatches: ['#d97706', '#fef3c7'],
    pageBg: 'bg-gradient-to-b from-amber-100/75 via-orange-50 to-rose-50 text-slate-900',
    cardClass: 'bg-gradient-to-br from-amber-100 via-orange-50 to-white border-amber-300 text-slate-900',
    panelClass: 'bg-white/90 border-amber-200/80',
    chipIdle: 'bg-white border-slate-200 text-slate-700 hover:border-amber-300',
    chipActive: 'bg-amber-600 border-amber-700 text-white shadow-sm',
    accentText: 'text-amber-700',
    saveButton: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/25',
    ringColor: 'ring-amber-500',
    inputClass: 'bg-white border-amber-200 focus:ring-amber-500 text-slate-900 placeholder-slate-400',
    headerBadge: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  {
    id: 'lavender_mist',
    nome: 'Lavanda',
    isDark: false,
    swatches: ['#7c3aed', '#ede9fe'],
    pageBg: 'bg-gradient-to-b from-violet-100/75 via-purple-50 to-fuchsia-50 text-slate-900',
    cardClass: 'bg-gradient-to-br from-violet-100 via-purple-50 to-white border-violet-300 text-slate-900',
    panelClass: 'bg-white/90 border-violet-200/80',
    chipIdle: 'bg-white border-slate-200 text-slate-700 hover:border-violet-300',
    chipActive: 'bg-violet-600 border-violet-700 text-white shadow-sm',
    accentText: 'text-violet-700',
    saveButton: 'bg-violet-600 hover:bg-violet-700 text-white shadow-violet-500/25',
    ringColor: 'ring-violet-500',
    inputClass: 'bg-white border-violet-200 focus:ring-violet-500 text-slate-900 placeholder-slate-400',
    headerBadge: 'bg-violet-100 text-violet-800 border-violet-300',
  },
  {
    id: 'night_calm',
    nome: 'Noturno',
    isDark: true,
    swatches: ['#14b8a6', '#0f172a'],
    pageBg: 'bg-gradient-to-b from-slate-950 via-slate-900 to-teal-950 text-slate-100',
    cardClass: 'bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/90 border-slate-700 text-slate-100',
    panelClass: 'bg-slate-800/70 border-slate-700',
    chipIdle: 'bg-slate-800 border-slate-700 text-slate-300 hover:border-teal-500/50',
    chipActive: 'bg-teal-500 border-teal-400 text-slate-950 shadow-sm font-bold',
    accentText: 'text-teal-300',
    saveButton: 'bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold shadow-teal-500/25',
    ringColor: 'ring-teal-400',
    inputClass: 'bg-slate-900 border-slate-700 focus:ring-teal-500 text-white placeholder-slate-500',
    headerBadge: 'bg-teal-500/20 text-teal-200 border-teal-500/40',
  },
];

export function resolveTheme(modo: 'kids' | 'teen' | 'adulto', temaId?: string): DiaryThemeConfig {
  const map: Record<string, string> = {
    // Mapeamento de aliases antigos usados no mockData para os temas visuais atuais
    sunshine: 'safari',
    space: 'galaxia',
    candy: 'reino',
    ocean: 'floresta',
    nature: 'floresta',
    cyber_dark: 'cyberpunk',
    lofi_purple: 'sunset',
    midnight_blue: 'synthwave',
    aurora_rose: 'clean_light',
    nordic_calm: 'deep_ocean',
    minimal_slate: 'night_calm',
    warm_sand: 'sunset_calm',
  };

  const normalized = (temaId && map[temaId]) || temaId;

  if (modo === 'kids') {
    return TEMAS_KIDS.find((t) => t.id === normalized) || TEMAS_KIDS[0];
  }
  if (modo === 'teen') {
    return TEMAS_TEEN.find((t) => t.id === normalized) || TEMAS_TEEN[0];
  }
  return TEMAS_ADULTO.find((t) => t.id === normalized) || TEMAS_ADULTO[0];
}
