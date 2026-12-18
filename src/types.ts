export interface EfetivoItem {
  id: string;
  funcao: string;
  qtd: number;
}

export interface FotoItem {
  id: string;
  src: string;
  descricao: string;
}

export interface RecurringActivityItem {
  id: string;
  text: string;
  setor?: string;
}

export const DEFAULT_RECURRING_SECTORS: string[] = [
  'Térreo',
  '1º Pavimento',
  '2º Pavimento',
  'Cobertura',
  'Fachada',
  'Área Externa',
  'Canteiro Geral',
];

export const DEFAULT_RECURRING_ACTIVITIES: RecurringActivityItem[] = [
  { id: 'rec_1', text: 'Execução de alvenaria de vedação' },
  { id: 'rec_2', text: 'Chapisco e reboco de paredes' },
  { id: 'rec_3', text: 'Montagem de forma e escoramento' },
  { id: 'rec_4', text: 'Armação de aço (pilares e vigas)' },
  { id: 'rec_5', text: 'Concretagem de estrutura' },
  { id: 'rec_6', text: 'Instalações elétricas e hidráulicas' },
  { id: 'rec_7', text: 'Limpeza e organização do canteiro' },
];

export interface RDOData {
  id: string;
  createdAt: string;
  updatedAt: string;
  obra: string;
  data: string; // YYYY-MM-DD
  engenheiro: string;
  crea: string;
  climaManha: string;
  climaTarde: string;
  praticabilidade: string;
  efetivo: EfetivoItem[];
  atividades: string;
  ocorrencias: string;
  fotos: FotoItem[];
  fotoCount?: number;
}

export const DEFAULT_EFETIVO: EfetivoItem[] = [
  { id: '1', funcao: 'Mestre / Encarregado', qtd: 1 },
  { id: '2', funcao: 'Pedreiros', qtd: 2 },
  { id: '3', funcao: 'Serventes / Ajudantes', qtd: 3 },
  { id: '4', funcao: 'Eletricistas / Encanadores', qtd: 0 },
  { id: '5', funcao: 'Carpinteiro', qtd: 1 },
  { id: '6', funcao: 'Betoneiro', qtd: 1 },
  { id: '7', funcao: 'Bombeiros', qtd: 0 },
  { id: '8', funcao: 'Tec. Arcondicionado', qtd: 0 },
  { id: '9', funcao: 'Montador de Andaime', qtd: 0 },
  { id: '10', funcao: 'Tec. ACM', qtd: 0 },
];

export const CLIMA_OPTIONS = [
  'Sol / Céu Limpo',
  'Nublado',
  'Chuva Leve',
  'Chuva Forte',
];

export const PRATICABILIDADE_OPTIONS = [
  'Praticável (Trabalho Normal)',
  'Parcialmente Praticável',
  'Impraticável (Paralisação)',
];

export interface RDODefaultProfile {
  obra: string;
  engenheiro: string;
  crea: string;
}

export const INITIAL_DEFAULT_PROFILE: RDODefaultProfile = {
  obra: 'Residencial Fontana',
  engenheiro: 'Eng. Breno Boaventura',
  crea: 'CREA-DF 33170/D-DF',
};

export function getTodayDateString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyRDO(
  profile?: Partial<RDODefaultProfile>,
  defaultEfetivo?: EfetivoItem[]
): RDOData {
  const efetivoBase = Array.isArray(defaultEfetivo) ? defaultEfetivo : DEFAULT_EFETIVO;
  return {
    id: `rdo_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    obra: profile?.obra ?? INITIAL_DEFAULT_PROFILE.obra,
    data: getTodayDateString(),
    engenheiro: profile?.engenheiro ?? INITIAL_DEFAULT_PROFILE.engenheiro,
    crea: profile?.crea ?? INITIAL_DEFAULT_PROFILE.crea,
    climaManha: 'Sol / Céu Limpo',
    climaTarde: 'Sol / Céu Limpo',
    praticabilidade: 'Praticável (Trabalho Normal)',
    efetivo: efetivoBase.map((item) => ({ ...item })),
    atividades: '',
    ocorrencias: '',
    fotos: [],
  };
}
