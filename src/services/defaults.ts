import {
  RDODefaultProfile,
  INITIAL_DEFAULT_PROFILE,
  EfetivoItem,
  DEFAULT_EFETIVO,
  RecurringActivityItem,
  DEFAULT_RECURRING_ACTIVITIES,
  DEFAULT_RECURRING_SECTORS,
} from '../types';

const DEFAULT_PROFILE_KEY = 'rdo_default_identification_profile';
const DEFAULT_EFETIVO_KEY = 'rdo_default_workforce_profile';
const RECURRING_ACTIVITIES_KEY = 'rdo_recurring_activities_v1';
const RECURRING_SECTORS_KEY = 'rdo_recurring_sectors_v1';

export function getDefaultProfile(): RDODefaultProfile {
  if (typeof window === 'undefined') {
    return { ...INITIAL_DEFAULT_PROFILE };
  }
  try {
    const raw = localStorage.getItem(DEFAULT_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        obra: typeof parsed.obra === 'string' ? parsed.obra : INITIAL_DEFAULT_PROFILE.obra,
        engenheiro: typeof parsed.engenheiro === 'string' ? parsed.engenheiro : INITIAL_DEFAULT_PROFILE.engenheiro,
        crea: typeof parsed.crea === 'string' ? parsed.crea : INITIAL_DEFAULT_PROFILE.crea,
      };
    }
  } catch (err) {
    console.warn('Erro ao carregar dados padrão:', err);
  }
  return { ...INITIAL_DEFAULT_PROFILE };
}

export function saveDefaultProfile(profile: RDODefaultProfile): void {
  try {
    localStorage.setItem(DEFAULT_PROFILE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.warn('Erro ao salvar dados padrão:', err);
  }
}

export function resetDefaultProfile(): RDODefaultProfile {
  try {
    localStorage.removeItem(DEFAULT_PROFILE_KEY);
  } catch (err) {
    console.warn('Erro ao resetar dados padrão:', err);
  }
  return { ...INITIAL_DEFAULT_PROFILE };
}

export function hasCustomDefaultProfile(): boolean {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem(DEFAULT_PROFILE_KEY);
}

export function getDefaultEfetivo(): EfetivoItem[] {
  if (typeof window === 'undefined') {
    return DEFAULT_EFETIVO.map((item) => ({ ...item }));
  }
  try {
    const raw = localStorage.getItem(DEFAULT_EFETIVO_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item, idx) => ({
          id: typeof item?.id === 'string' && item.id ? item.id : `def_${idx + 1}`,
          funcao: typeof item?.funcao === 'string' ? item.funcao : '',
          qtd: Math.max(0, Number(item?.qtd) || 0),
        }));
      }
    }
  } catch (err) {
    console.warn('Erro ao carregar efetivo padrão:', err);
  }
  return DEFAULT_EFETIVO.map((item) => ({ ...item }));
}

export function saveDefaultEfetivo(efetivo: EfetivoItem[]): void {
  try {
    const sanitized = efetivo.map((item) => ({
      id: item.id,
      funcao: item.funcao.trim(),
      qtd: Math.max(0, Number(item.qtd) || 0),
    }));
    localStorage.setItem(DEFAULT_EFETIVO_KEY, JSON.stringify(sanitized));
  } catch (err) {
    console.warn('Erro ao salvar efetivo padrão:', err);
  }
}

export function resetDefaultEfetivo(): EfetivoItem[] {
  try {
    localStorage.removeItem(DEFAULT_EFETIVO_KEY);
  } catch (err) {
    console.warn('Erro ao resetar efetivo padrão:', err);
  }
  return DEFAULT_EFETIVO.map((item) => ({ ...item }));
}

export function hasCustomDefaultEfetivo(): boolean {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem(DEFAULT_EFETIVO_KEY);
}

export function getRecurringActivities(): RecurringActivityItem[] {
  if (typeof window === 'undefined') {
    return DEFAULT_RECURRING_ACTIVITIES.map((item) => ({ ...item }));
  }
  try {
    const raw = localStorage.getItem(RECURRING_ACTIVITIES_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item) => typeof item?.text === 'string' && item.text.trim().length > 0)
          .map((item, idx) => ({
            id: typeof item?.id === 'string' && item.id ? item.id : `rec_${idx + 1}`,
            text: item.text.trim(),
            setor:
              typeof item?.setor === 'string' && item.setor.trim().length > 0
                ? item.setor.trim()
                : undefined,
          }));
      }
    }
  } catch (err) {
    console.warn('Erro ao carregar atividades recorrentes:', err);
  }
  return DEFAULT_RECURRING_ACTIVITIES.map((item) => ({ ...item }));
}

export function saveRecurringActivities(items: RecurringActivityItem[]): void {
  try {
    const sanitized = items
      .filter((item) => item.text.trim().length > 0)
      .map((item) => ({
        id: item.id,
        text: item.text.trim(),
        ...(item.setor && item.setor.trim() ? { setor: item.setor.trim() } : {}),
      }));
    localStorage.setItem(RECURRING_ACTIVITIES_KEY, JSON.stringify(sanitized));
  } catch (err) {
    console.warn('Erro ao salvar atividades recorrentes:', err);
  }
}

export function resetRecurringActivities(): RecurringActivityItem[] {
  try {
    localStorage.removeItem(RECURRING_ACTIVITIES_KEY);
  } catch (err) {
    console.warn('Erro ao restaurar atividades recorrentes:', err);
  }
  return DEFAULT_RECURRING_ACTIVITIES.map((item) => ({ ...item }));
}

export function getRecurringSectors(): string[] {
  if (typeof window === 'undefined') {
    return [...DEFAULT_RECURRING_SECTORS];
  }
  try {
    const raw = localStorage.getItem(RECURRING_SECTORS_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((s) => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim());
      }
    }
  } catch (err) {
    console.warn('Erro ao carregar setores recorrentes:', err);
  }
  return [...DEFAULT_RECURRING_SECTORS];
}

export function saveRecurringSectors(sectors: string[]): void {
  try {
    const unique: string[] = [];
    const seen = new Set<string>();
    for (const s of sectors) {
      const trimmed = s.trim();
      if (trimmed && !seen.has(trimmed.toLowerCase())) {
        seen.add(trimmed.toLowerCase());
        unique.push(trimmed);
      }
    }
    localStorage.setItem(RECURRING_SECTORS_KEY, JSON.stringify(unique));
  } catch (err) {
    console.warn('Erro ao salvar setores recorrentes:', err);
  }
}

export function resetRecurringSectors(): string[] {
  try {
    localStorage.removeItem(RECURRING_SECTORS_KEY);
  } catch (err) {
    console.warn('Erro ao restaurar setores recorrentes:', err);
  }
  return [...DEFAULT_RECURRING_SECTORS];
}
