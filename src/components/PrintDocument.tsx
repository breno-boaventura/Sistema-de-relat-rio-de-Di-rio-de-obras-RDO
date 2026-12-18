import React from 'react';
import { RDOData, EfetivoItem } from '../types';

interface PrintDocumentProps {
  rdo: RDOData;
  isPreview?: boolean;
}

function formatDateBR(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
}

function getWeekdayPTBR(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return '';
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (isNaN(d.getTime())) return '';
  const weekdays = [
    'Domingo',
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado',
  ];
  return weekdays[d.getDay()] || '';
}

function getReportCode(isoDate: string): string {
  if (!isoDate) return 'RDO-0000';
  return `RDO-${isoDate.replace(/-/g, '')}`;
}

function getPraticabilidadeBadgeStyle(status: string): {
  bg: string;
  border: string;
  text: string;
  dot: string;
} {
  const normalized = (status || '').toLowerCase();
  if (normalized.includes('impratic')) {
    return { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b', dot: '#dc2626' };
  }
  if (normalized.includes('parcial')) {
    return { bg: '#fffbeb', border: '#fcd34d', text: '#92400e', dot: '#d97706' };
  }
  return { bg: '#f0fdf4', border: '#86efac', text: '#166534', dot: '#16a34a' };
}

function WeatherGlyph({ clima }: { clima: string }) {
  const lower = (clima || '').toLowerCase();
  if (lower.includes('chuva forte')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1e3a8a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '5px', flexShrink: 0 }}>
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
        <path d="m8 19-1 3" />
        <path d="m12 19-1 3" />
        <path d="m16 19-1 3" />
      </svg>
    );
  }
  if (lower.includes('chuva')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1e3a8a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '5px', flexShrink: 0 }}>
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
        <path d="M10 19v2" />
        <path d="M14 19v2" />
      </svg>
    );
  }
  if (lower.includes('nublado')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '5px', flexShrink: 0 }}>
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '5px', flexShrink: 0 }}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

const SectionBar: React.FC<{
  index: string;
  title: string;
  rightText?: string;
}> = ({ index, title, rightText }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: '#f1f5f9',
      borderBottom: '1px solid #cbd5e1',
      padding: '6px 10px',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#1e3a8a',
          color: '#ffffff',
          fontSize: '9px',
          fontWeight: 700,
          padding: '2px 5px',
          borderRadius: '3px',
          letterSpacing: '0.04em',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {index}
      </span>
      <span
        style={{
          fontSize: '10.5px',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: '#0f172a',
        }}
      >
        {title}
      </span>
    </div>
    {rightText && (
      <span
        style={{
          fontSize: '9.5px',
          fontWeight: 700,
          color: '#1e3a8a',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {rightText}
      </span>
    )}
  </div>
);

export const PrintDocument: React.FC<PrintDocumentProps> = ({ rdo, isPreview = false }) => {
  const efetivoList = rdo.efetivo || [];
  const totalWorkers = efetivoList.reduce((acc, curr) => acc + (Number(curr.qtd) || 0), 0);
  const activeRoles = efetivoList.filter((e) => Number(e.qtd) > 0).length;

  const formattedDate = formatDateBR(rdo.data);
  const weekday = getWeekdayPTBR(rdo.data);
  const reportCode = getReportCode(rdo.data);
  const pratStyle = getPraticabilidadeBadgeStyle(rdo.praticabilidade);

  // Split workforce into 2 paired columns for compact, executive density
  const half = Math.ceil(efetivoList.length / 2);
  const workforcePairs: Array<{ left: EfetivoItem; right?: EfetivoItem }> = [];
  for (let i = 0; i < half; i++) {
    workforcePairs.push({
      left: efetivoList[i],
      right: efetivoList[i + half],
    });
  }

  // Group photos into pairs for clean print row breaks
  const fotos = rdo.fotos || [];
  const photoRows: Array<Array<{ item: (typeof fotos)[number]; globalIndex: number }>> = [];
  for (let i = 0; i < fotos.length; i += 2) {
    const row = [{ item: fotos[i], globalIndex: i }];
    if (fotos[i + 1]) {
      row.push({ item: fotos[i + 1], globalIndex: i + 1 });
    }
    photoRows.push(row);
  }

  const rootClass = isPreview
    ? 'bg-white text-slate-900 font-sans border border-slate-300 shadow-md mx-auto rounded-sm'
    : 'print-only hidden bg-white text-slate-900 font-sans';

  return (
    <div
      className={rootClass}
      style={
        isPreview
          ? {
              width: '100%',
              maxWidth: '794px',
              padding: '28px 32px',
              boxSizing: 'border-box',
            }
          : undefined
      }
    >
      {/* Top Institutional Engineering Accent Bar */}
      <div
        style={{
          height: '4px',
          backgroundColor: '#1e3a8a',
          marginBottom: '12px',
          borderRadius: '1px',
        }}
      />

      {/* Masthead / Cabeçalho Técnico */}
      <div
        className="print-avoid-break"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'stretch',
          gap: '14px',
          borderBottom: '1.5px solid #0f172a',
          paddingBottom: '12px',
          marginBottom: '12px',
        }}
      >
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontSize: '9px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: '#1e3a8a',
              marginBottom: '3px',
            }}
          >
            Engenharia Civil · Controle Técnico de Canteiro
          </div>
          <h1
            style={{
              fontSize: '18px',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.02em',
              color: '#0f172a',
              margin: '0 0 3px 0',
              lineHeight: 1.15,
            }}
          >
            Relatório Diário de Obra (RDO)
          </h1>
          <p
            style={{
              fontSize: '10.5px',
              color: '#475569',
              margin: 0,
              lineHeight: 1.35,
            }}
          >
            Documento oficial de acompanhamento físico, efetivo, clima e ocorrências
          </p>
        </div>

        {/* Framed Date & Reference Card */}
        <div
          style={{
            minWidth: '158px',
            border: '1px solid #cbd5e1',
            backgroundColor: '#f8fafc',
            borderRadius: '4px',
            padding: '7px 11px',
            textAlign: 'right',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontSize: '8.5px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#64748b',
            }}
          >
            Data do Registro
          </div>
          <div
            style={{
              fontSize: '15px',
              fontWeight: 800,
              color: '#0f172a',
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1.2,
              marginTop: '1px',
            }}
          >
            {formattedDate}
          </div>
          <div
            style={{
              fontSize: '9.5px',
              color: '#334155',
              fontWeight: 600,
              marginTop: '2px',
            }}
          >
            {weekday ? `${weekday} · ` : ''}
            <span style={{ color: '#1e3a8a', fontVariantNumeric: 'tabular-nums' }}>
              {reportCode}
            </span>
          </div>
        </div>
      </div>

      {/* 1. IDENTIFICAÇÃO GERAL */}
      <div
        className="print-avoid-break"
        style={{
          border: '1px solid #cbd5e1',
          borderRadius: '4px',
          marginBottom: '10px',
          backgroundColor: '#ffffff',
        }}
      >
        <SectionBar index="01" title="Identificação Geral" />
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td
                style={{
                  width: '55%',
                  padding: '7px 10px',
                  borderBottom: '1px solid #e2e8f0',
                  borderRight: '1px solid #e2e8f0',
                  verticalAlign: 'top',
                }}
              >
                <div
                  style={{
                    fontSize: '8.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#64748b',
                    marginBottom: '2px',
                  }}
                >
                  Obra / Empreendimento / Contrato
                </div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0f172a' }}>
                  {rdo.obra || '-'}
                </div>
              </td>
              <td
                style={{
                  width: '45%',
                  padding: '7px 10px',
                  borderBottom: '1px solid #e2e8f0',
                  verticalAlign: 'top',
                }}
              >
                <div
                  style={{
                    fontSize: '8.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#64748b',
                    marginBottom: '2px',
                  }}
                >
                  Data de Referência
                </div>
                <div
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#0f172a',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formattedDate} {weekday ? `(${weekday})` : ''}
                </div>
              </td>
            </tr>
            <tr>
              <td
                style={{
                  width: '55%',
                  padding: '7px 10px',
                  borderRight: '1px solid #e2e8f0',
                  verticalAlign: 'top',
                }}
              >
                <div
                  style={{
                    fontSize: '8.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#64748b',
                    marginBottom: '2px',
                  }}
                >
                  Engenheiro Responsável
                </div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#0f172a' }}>
                  {rdo.engenheiro || '-'}
                </div>
              </td>
              <td style={{ width: '45%', padding: '7px 10px', verticalAlign: 'top' }}>
                <div
                  style={{
                    fontSize: '8.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#64748b',
                    marginBottom: '2px',
                  }}
                >
                  Registro Profissional (CREA / ART)
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#0f172a',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {rdo.crea || '-'}
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 2. CONDIÇÕES CLIMÁTICAS E PRATICABILIDADE */}
      <div
        className="print-avoid-break"
        style={{
          border: '1px solid #cbd5e1',
          borderRadius: '4px',
          marginBottom: '10px',
          backgroundColor: '#ffffff',
        }}
      >
        <SectionBar index="02" title="Condições Climáticas e Praticabilidade" />
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td
                style={{
                  width: '50%',
                  padding: '7px 10px',
                  borderRight: '1px solid #e2e8f0',
                  borderBottom: '1px solid #e2e8f0',
                  verticalAlign: 'top',
                }}
              >
                <div
                  style={{
                    fontSize: '8.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#64748b',
                    marginBottom: '3px',
                  }}
                >
                  Período da Manhã
                </div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#0f172a' }}>
                  <WeatherGlyph clima={rdo.climaManha} />
                  <span style={{ verticalAlign: 'middle' }}>{rdo.climaManha || '-'}</span>
                </div>
              </td>

              <td
                style={{
                  width: '50%',
                  padding: '7px 10px',
                  borderBottom: '1px solid #e2e8f0',
                  verticalAlign: 'top',
                }}
              >
                <div
                  style={{
                    fontSize: '8.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#64748b',
                    marginBottom: '3px',
                  }}
                >
                  Período da Tarde
                </div>
                <div style={{ fontSize: '11px', fontWeight: 600, color: '#0f172a' }}>
                  <WeatherGlyph clima={rdo.climaTarde} />
                  <span style={{ verticalAlign: 'middle' }}>{rdo.climaTarde || '-'}</span>
                </div>
              </td>
            </tr>

            <tr>
              <td colSpan={2} style={{ padding: '7px 10px', verticalAlign: 'middle' }}>
                <span
                  style={{
                    fontSize: '8.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#64748b',
                    marginRight: '8px',
                    verticalAlign: 'middle',
                  }}
                >
                  Condição de Trabalho:
                </span>
                <span
                  style={{
                    display: 'inline-block',
                    backgroundColor: pratStyle.bg,
                    border: `1px solid ${pratStyle.border}`,
                    color: pratStyle.text,
                    fontSize: '10.5px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '3px',
                    verticalAlign: 'middle',
                  }}
                >
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      backgroundColor: pratStyle.dot,
                      display: 'inline-block',
                      marginRight: '6px',
                      verticalAlign: 'middle',
                    }}
                  />
                  <span style={{ verticalAlign: 'middle' }}>
                    {rdo.praticabilidade || 'Praticável (Trabalho Normal)'}
                  </span>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 3. CONTROLE DE EFETIVO (MATRIZ COMPACTA 2 COLUNAS) */}
      <div
        className="print-avoid-break"
        style={{
          border: '1px solid #cbd5e1',
          borderRadius: '4px',
          overflow: 'hidden',
          marginBottom: '10px',
          backgroundColor: '#ffffff',
        }}
      >
        <SectionBar
          index="03"
          title="Controle de Efetivo (Mão de Obra)"
          rightText={`Total em Campo: ${totalWorkers} ${totalWorkers === 1 ? 'colaborador' : 'colaboradores'} · ${activeRoles} ${activeRoles === 1 ? 'função ativa' : 'funções ativas'}`}
        />

        {efetivoList.length > 0 ? (
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '10.5px',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <thead>
              <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #cbd5e1' }}>
                <th
                  style={{
                    textAlign: 'left',
                    padding: '5px 10px',
                    fontSize: '9px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: '#475569',
                  }}
                >
                  Função / Especialidade
                </th>
                <th
                  style={{
                    textAlign: 'center',
                    padding: '5px 8px',
                    width: '54px',
                    fontSize: '9px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: '#475569',
                    borderRight: '1.5px solid #94a3b8',
                  }}
                >
                  Qtd
                </th>
                <th
                  style={{
                    textAlign: 'left',
                    padding: '5px 10px',
                    fontSize: '9px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: '#475569',
                  }}
                >
                  Função / Especialidade
                </th>
                <th
                  style={{
                    textAlign: 'center',
                    padding: '5px 8px',
                    width: '54px',
                    fontSize: '9px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: '#475569',
                  }}
                >
                  Qtd
                </th>
              </tr>
            </thead>
            <tbody>
              {workforcePairs.map((pair, rowIdx) => {
                const leftQtd = Number(pair.left.qtd) || 0;
                const rightQtd = pair.right ? Number(pair.right.qtd) || 0 : 0;
                const rowBg = rowIdx % 2 === 1 ? '#f8fafc' : '#ffffff';

                return (
                  <tr
                    key={pair.left.id || rowIdx}
                    style={{
                      backgroundColor: rowBg,
                      borderBottom: '1px solid #e2e8f0',
                    }}
                  >
                    <td
                      style={{
                        padding: '4.5px 10px',
                        color: leftQtd > 0 ? '#0f172a' : '#64748b',
                        fontWeight: leftQtd > 0 ? 600 : 400,
                      }}
                    >
                      {pair.left.funcao}
                    </td>
                    <td
                      style={{
                        padding: '4.5px 8px',
                        textAlign: 'center',
                        fontWeight: leftQtd > 0 ? 800 : 500,
                        color: leftQtd > 0 ? '#1e3a8a' : '#94a3b8',
                        borderRight: '1.5px solid #94a3b8',
                      }}
                    >
                      {leftQtd}
                    </td>
                    <td
                      style={{
                        padding: '4.5px 10px',
                        color: pair.right ? (rightQtd > 0 ? '#0f172a' : '#64748b') : '#94a3b8',
                        fontWeight: pair.right && rightQtd > 0 ? 600 : 400,
                      }}
                    >
                      {pair.right ? pair.right.funcao : ''}
                    </td>
                    <td
                      style={{
                        padding: '4.5px 8px',
                        textAlign: 'center',
                        fontWeight: pair.right && rightQtd > 0 ? 800 : 500,
                        color: pair.right ? (rightQtd > 0 ? '#1e3a8a' : '#94a3b8') : '#94a3b8',
                      }}
                    >
                      {pair.right ? rightQtd : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ backgroundColor: '#f1f5f9' }}>
                <td
                  colSpan={3}
                  style={{
                    padding: '5px 10px',
                    textAlign: 'right',
                    fontSize: '9.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: '#334155',
                  }}
                >
                  Total Geral de Efetivo Diário
                </td>
                <td
                  style={{
                    padding: '5px 8px',
                    textAlign: 'center',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    color: '#1e3a8a',
                  }}
                >
                  {totalWorkers}
                </td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <div style={{ padding: '10px', fontSize: '10.5px', color: '#64748b', fontStyle: 'italic' }}>
            Nenhuma função registrada no controle de efetivo.
          </div>
        )}
      </div>

      {/* 4. ATIVIDADES EXECUTADAS */}
      <div
        className="print-avoid-break"
        style={{
          border: '1px solid #cbd5e1',
          borderRadius: '4px',
          marginBottom: '10px',
          backgroundColor: '#ffffff',
        }}
      >
        <SectionBar index="04" title="Atividades Executadas (Avanço Físico)" />
        <div
          style={{
            padding: '9px 12px',
            minHeight: '48px',
            fontSize: '11px',
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            color: rdo.atividades?.trim() ? '#0f172a' : '#64748b',
            fontStyle: rdo.atividades?.trim() ? 'normal' : 'italic',
          }}
        >
          {rdo.atividades?.trim() || 'Nenhuma atividade lançada para a presente data.'}
        </div>
      </div>

      {/* 5. OCORRÊNCIAS / SEGURANÇA / VISITAS */}
      <div
        className="print-avoid-break"
        style={{
          border: '1px solid #cbd5e1',
          borderRadius: '4px',
          marginBottom: '10px',
          backgroundColor: '#ffffff',
        }}
      >
        <SectionBar index="05" title="Ocorrências, Segurança do Trabalho e Visitas" />
        <div
          style={{
            padding: '9px 12px',
            minHeight: '38px',
            fontSize: '11px',
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            color: rdo.ocorrencias?.trim() ? '#0f172a' : '#64748b',
            fontStyle: rdo.ocorrencias?.trim() ? 'normal' : 'italic',
          }}
        >
          {rdo.ocorrencias?.trim() || 'Sem ocorrências anormais registradas nesta data.'}
        </div>
      </div>

      {/* 6. REGISTRO FOTOGRÁFICO DO DIA */}
      {fotos.length > 0 && (
        <div
          style={{
            border: '1px solid #cbd5e1',
            borderRadius: '4px',
            overflow: 'hidden',
            marginBottom: '12px',
            backgroundColor: '#ffffff',
          }}
        >
          <SectionBar
            index="06"
            title="Registro Fotográfico do Dia"
            rightText={`${fotos.length} ${fotos.length === 1 ? 'imagem anexada' : 'imagens anexadas'}`}
          />
          <div style={{ padding: '10px' }}>
            {photoRows.map((row, rIdx) => (
              <div
                key={rIdx}
                className="print-photo-row"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '10px',
                  marginBottom: rIdx < photoRows.length - 1 ? '10px' : '0',
                }}
              >
                {row.map(({ item, globalIndex }) => {
                  const figNum = String(globalIndex + 1).padStart(2, '0');
                  return (
                    <div
                      key={item.id || globalIndex}
                      style={{
                        border: '1px solid #cbd5e1',
                        borderRadius: '4px',
                        overflow: 'hidden',
                        backgroundColor: '#ffffff',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <div
                        style={{
                          height: '165px',
                          backgroundColor: '#f8fafc',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '4px',
                        }}
                      >
                        <img
                          src={item.src}
                          alt={`Foto ${figNum}`}
                          style={{
                            maxWidth: '100%',
                            maxHeight: '100%',
                            width: 'auto',
                            height: 'auto',
                            display: 'block',
                            borderRadius: '2px',
                          }}
                        />
                      </div>
                      <div
                        style={{
                          borderTop: '1px solid #e2e8f0',
                          padding: '6px 8px',
                          fontSize: '10px',
                          lineHeight: 1.35,
                          color: '#1e293b',
                          wordBreak: 'break-word',
                        }}
                      >
                        <span
                          style={{
                            fontWeight: 800,
                            color: '#1e3a8a',
                            marginRight: '5px',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          Fig. {figNum}
                        </span>
                        <span>
                          {item.descricao || `Registro fotográfico da obra - ${formattedDate}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VALIDAÇÃO E ASSINATURAS */}
      <div
        className="print-avoid-break"
        style={{
          marginTop: '24px',
          paddingTop: '10px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '36px',
        }}
      >
        <div style={{ textAlign: 'center', paddingTop: '22px' }}>
          <div
            style={{
              borderTop: '1px solid #0f172a',
              width: '88%',
              margin: '0 auto 5px auto',
            }}
          />
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#0f172a' }}>
            Responsável pelo Preenchimento
          </div>
          <div style={{ fontSize: '9.5px', color: '#64748b', marginTop: '2px' }}>
            Controle de Campo · {formattedDate}
          </div>
        </div>

        <div style={{ textAlign: 'center', paddingTop: '22px' }}>
          <div
            style={{
              borderTop: '1px solid #0f172a',
              width: '88%',
              margin: '0 auto 5px auto',
            }}
          />
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#0f172a' }}>
            {rdo.engenheiro?.trim() || 'Engenheiro Responsável / Fiscalização'}
          </div>
          <div style={{ fontSize: '9.5px', color: '#64748b', marginTop: '2px' }}>
            {rdo.crea?.trim() ? `Engenheiro Responsável · ${rdo.crea}` : 'Engenheiro Responsável / Fiscalização'}
          </div>
        </div>
      </div>

      {/* Rodapé Técnico */}
      <div
        style={{
          marginTop: '16px',
          paddingTop: '6px',
          borderTop: '1px solid #cbd5e1',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '8.5px',
          color: '#64748b',
        }}
      >
        <span>
          Relatório Diário de Obra · {rdo.obra || 'Obra'} · {formattedDate}
        </span>
        <span>Documento Técnico de Engenharia</span>
      </div>
    </div>
  );
};
