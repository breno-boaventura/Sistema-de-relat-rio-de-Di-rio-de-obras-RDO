import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { RDOData, EfetivoItem } from '../types';

export function formatDateBR(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
}

export function sanitizeFileName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

function getWeatherSvg(clima: string): string {
  const lower = (clima || '').toLowerCase();
  if (lower.includes('chuva forte')) {
    return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1e3a8a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;margin-right:5px;flex-shrink:0;"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="m8 19-1 3"/><path d="m12 19-1 3"/><path d="m16 19-1 3"/></svg>`;
  }
  if (lower.includes('chuva')) {
    return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#1e3a8a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;margin-right:5px;flex-shrink:0;"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M10 19v2"/><path d="M14 19v2"/></svg>`;
  }
  if (lower.includes('nublado')) {
    return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;margin-right:5px;flex-shrink:0;"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`;
  }
  return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#b45309" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;margin-right:5px;flex-shrink:0;"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
}

function renderSectionBar(index: string, title: string, rightText?: string): string {
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;background-color:#f1f5f9;border-bottom:1px solid #cbd5e1;padding:6px 10px;">
      <div style="display:flex;align-items:center;gap:7px;">
        <span style="display:inline-flex;align-items:center;justify-content:center;background-color:#1e3a8a;color:#ffffff;font-size:9px;font-weight:700;padding:2px 5px;border-radius:3px;letter-spacing:0.04em;font-variant-numeric:tabular-nums;">
          ${escapeHtml(index)}
        </span>
        <span style="font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#0f172a;">
          ${escapeHtml(title)}
        </span>
      </div>
      ${
        rightText
          ? `<span style="font-size:9.5px;font-weight:700;color:#1e3a8a;font-variant-numeric:tabular-nums;">${escapeHtml(rightText)}</span>`
          : ''
      }
    </div>
  `;
}

interface ReportBlockSpec {
  id: string;
  kind: 'masthead' | 'section' | 'photo-first' | 'photo-row' | 'signatures';
  html: string;
}

function buildReportBlocks(rdo: RDOData): ReportBlockSpec[] {
  const formattedDate = formatDateBR(rdo.data);
  const weekday = getWeekdayPTBR(rdo.data);
  const reportCode = getReportCode(rdo.data);
  const pratStyle = getPraticabilidadeBadgeStyle(rdo.praticabilidade);

  const efetivoList: EfetivoItem[] = rdo.efetivo || [];
  const totalWorkers = efetivoList.reduce((acc, curr) => acc + (Number(curr.qtd) || 0), 0);
  const activeRoles = efetivoList.filter((e) => Number(e.qtd) > 0).length;

  const blocks: ReportBlockSpec[] = [];

  // 0. Masthead
  blocks.push({
    id: 'masthead',
    kind: 'masthead',
    html: `
      <div style="padding-bottom:10px;">
        <div style="height:4px;background-color:#1e3a8a;margin-bottom:12px;border-radius:1px;"></div>
        <div style="display:flex;justify-content:space-between;align-items:stretch;gap:14px;border-bottom:1.5px solid #0f172a;padding-bottom:12px;">
          <div style="flex:1;">
            <div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#1e3a8a;margin-bottom:3px;">
              Engenharia Civil · Controle Técnico de Canteiro
            </div>
            <h1 style="font-size:18px;font-weight:800;text-transform:uppercase;letter-spacing:0.02em;color:#0f172a;margin:0 0 3px 0;line-height:1.15;">
              Relatório Diário de Obra (RDO)
            </h1>
            <p style="font-size:10.5px;color:#475569;margin:0;line-height:1.35;">
              Documento oficial de acompanhamento físico, efetivo, clima e ocorrências
            </p>
          </div>
          <div style="min-width:158px;border:1px solid #cbd5e1;background-color:#f8fafc;border-radius:4px;padding:7px 11px;text-align:right;display:flex;flex-direction:column;justify-content:center;">
            <div style="font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;">
              Data do Registro
            </div>
            <div style="font-size:15px;font-weight:800;color:#0f172a;font-variant-numeric:tabular-nums;line-height:1.2;margin-top:1px;">
              ${escapeHtml(formattedDate)}
            </div>
            <div style="font-size:9.5px;color:#334155;font-weight:600;margin-top:2px;">
              ${weekday ? `${escapeHtml(weekday)} · ` : ''}<span style="color:#1e3a8a;font-variant-numeric:tabular-nums;">${escapeHtml(reportCode)}</span>
            </div>
          </div>
        </div>
      </div>
    `,
  });

  // 1. Identificação Geral
  blocks.push({
    id: 'identificacao',
    kind: 'section',
    html: `
      <div style="padding-bottom:10px;">
        <div style="border:1px solid #cbd5e1;border-radius:4px;background-color:#ffffff;">
          ${renderSectionBar('01', 'Identificação Geral')}
          <table style="width:100%;border-collapse:collapse;">
            <tbody>
              <tr>
                <td style="width:55%;padding:7px 10px;border-bottom:1px solid #e2e8f0;border-right:1px solid #e2e8f0;vertical-align:top;">
                  <div style="font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:2px;">
                    Obra / Empreendimento / Contrato
                  </div>
                  <div style="font-size:11.5px;font-weight:700;color:#0f172a;">
                    ${escapeHtml(rdo.obra || '-')}
                  </div>
                </td>
                <td style="width:45%;padding:7px 10px;border-bottom:1px solid #e2e8f0;vertical-align:top;">
                  <div style="font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:2px;">
                    Data de Referência
                  </div>
                  <div style="font-size:11.5px;font-weight:600;color:#0f172a;font-variant-numeric:tabular-nums;">
                    ${escapeHtml(formattedDate)}${weekday ? ` (${escapeHtml(weekday)})` : ''}
                  </div>
                </td>
              </tr>
              <tr>
                <td style="width:55%;padding:7px 10px;border-right:1px solid #e2e8f0;vertical-align:top;">
                  <div style="font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:2px;">
                    Engenheiro Responsável
                  </div>
                  <div style="font-size:11px;font-weight:600;color:#0f172a;">
                    ${escapeHtml(rdo.engenheiro || '-')}
                  </div>
                </td>
                <td style="width:45%;padding:7px 10px;vertical-align:top;">
                  <div style="font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:2px;">
                    Registro Profissional (CREA / ART)
                  </div>
                  <div style="font-size:11px;font-weight:600;color:#0f172a;font-variant-numeric:tabular-nums;">
                    ${escapeHtml(rdo.crea || '-')}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `,
  });

  // 2. Condições Climáticas e Praticabilidade
  blocks.push({
    id: 'clima',
    kind: 'section',
    html: `
      <div style="padding-bottom:10px;">
        <div style="border:1px solid #cbd5e1;border-radius:4px;background-color:#ffffff;">
          ${renderSectionBar('02', 'Condições Climáticas e Praticabilidade')}
          <table style="width:100%;border-collapse:collapse;">
            <tbody>
              <tr>
                <td style="width:50%;padding:7px 10px;border-right:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;vertical-align:top;">
                  <div style="font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:3px;">
                    Período da Manhã
                  </div>
                  <div style="font-size:11px;font-weight:600;color:#0f172a;">
                    ${getWeatherSvg(rdo.climaManha)}
                    <span style="vertical-align:middle;">${escapeHtml(rdo.climaManha || '-')}</span>
                  </div>
                </td>
                <td style="width:50%;padding:7px 10px;border-bottom:1px solid #e2e8f0;vertical-align:top;">
                  <div style="font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:3px;">
                    Período da Tarde
                  </div>
                  <div style="font-size:11px;font-weight:600;color:#0f172a;">
                    ${getWeatherSvg(rdo.climaTarde)}
                    <span style="vertical-align:middle;">${escapeHtml(rdo.climaTarde || '-')}</span>
                  </div>
                </td>
              </tr>
              <tr>
                <td colspan="2" style="padding:7px 10px;vertical-align:middle;">
                  <span style="font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-right:8px;vertical-align:middle;">
                    Condição de Trabalho:
                  </span>
                  <span style="display:inline-block;background-color:${pratStyle.bg};border:1px solid ${pratStyle.border};color:${pratStyle.text};font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:3px;vertical-align:middle;">
                    <span style="width:6px;height:6px;border-radius:50%;background-color:${pratStyle.dot};display:inline-block;margin-right:6px;vertical-align:middle;"></span>
                    <span style="vertical-align:middle;">${escapeHtml(rdo.praticabilidade || 'Praticável (Trabalho Normal)')}</span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `,
  });

  // 3. Controle de Efetivo (2-column compact matrix)
  const half = Math.ceil(efetivoList.length / 2);
  let workforceBodyHtml = '';
  for (let i = 0; i < half; i++) {
    const left = efetivoList[i];
    const right = efetivoList[i + half];
    const leftQtd = Number(left.qtd) || 0;
    const rightQtd = right ? Number(right.qtd) || 0 : 0;
    const rowBg = i % 2 === 1 ? '#f8fafc' : '#ffffff';

    workforceBodyHtml += `
      <tr style="background-color:${rowBg};border-bottom:1px solid #e2e8f0;">
        <td style="padding:4.5px 10px;color:${leftQtd > 0 ? '#0f172a' : '#64748b'};font-weight:${leftQtd > 0 ? '600' : '400'};">
          ${escapeHtml(left.funcao)}
        </td>
        <td style="padding:4.5px 8px;text-align:center;font-weight:${leftQtd > 0 ? '800' : '500'};color:${leftQtd > 0 ? '#1e3a8a' : '#94a3b8'};border-right:1.5px solid #94a3b8;">
          ${leftQtd}
        </td>
        <td style="padding:4.5px 10px;color:${right ? (rightQtd > 0 ? '#0f172a' : '#64748b') : '#94a3b8'};font-weight:${right && rightQtd > 0 ? '600' : '400'};">
          ${right ? escapeHtml(right.funcao) : ''}
        </td>
        <td style="padding:4.5px 8px;text-align:center;font-weight:${right && rightQtd > 0 ? '800' : '500'};color:${right ? (rightQtd > 0 ? '#1e3a8a' : '#94a3b8') : '#94a3b8'};">
          ${right ? rightQtd : ''}
        </td>
      </tr>
    `;
  }

  const workforceInnerHtml =
    efetivoList.length > 0
      ? `
      <table style="width:100%;border-collapse:collapse;font-size:10.5px;font-variant-numeric:tabular-nums;">
        <thead>
          <tr style="background-color:#f8fafc;border-bottom:1px solid #cbd5e1;">
            <th style="text-align:left;padding:5px 10px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#475569;">Função / Especialidade</th>
            <th style="text-align:center;padding:5px 8px;width:54px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#475569;border-right:1.5px solid #94a3b8;">Qtd</th>
            <th style="text-align:left;padding:5px 10px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#475569;">Função / Especialidade</th>
            <th style="text-align:center;padding:5px 8px;width:54px;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#475569;">Qtd</th>
          </tr>
        </thead>
        <tbody>${workforceBodyHtml}</tbody>
        <tfoot>
          <tr style="background-color:#f1f5f9;">
            <td colspan="3" style="padding:5px 10px;text-align:right;font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#334155;">
              Total Geral de Efetivo Diário
            </td>
            <td style="padding:5px 8px;text-align:center;font-size:11.5px;font-weight:800;color:#1e3a8a;">
              ${totalWorkers}
            </td>
          </tr>
        </tfoot>
      </table>
    `
      : `<div style="padding:10px;font-size:10.5px;color:#64748b;font-style:italic;">Nenhuma função registrada no controle de efetivo.</div>`;

  blocks.push({
    id: 'efetivo',
    kind: 'section',
    html: `
      <div style="padding-bottom:10px;">
        <div style="border:1px solid #cbd5e1;border-radius:4px;overflow:hidden;background-color:#ffffff;">
          ${renderSectionBar(
            '03',
            'Controle de Efetivo (Mão de Obra)',
            `Total em Campo: ${totalWorkers} ${totalWorkers === 1 ? 'colaborador' : 'colaboradores'} · ${activeRoles} ${activeRoles === 1 ? 'função ativa' : 'funções ativas'}`
          )}
          ${workforceInnerHtml}
        </div>
      </div>
    `,
  });

  // 4. Atividades Executadas
  const hasAtividades = Boolean(rdo.atividades && rdo.atividades.trim());
  const atividadesContent = hasAtividades
    ? escapeHtml(rdo.atividades.trim())
    : 'Nenhuma atividade lançada para a presente data.';
  blocks.push({
    id: 'atividades',
    kind: 'section',
    html: `
      <div style="padding-bottom:10px;">
        <div style="border:1px solid #cbd5e1;border-radius:4px;background-color:#ffffff;">
          ${renderSectionBar('04', 'Atividades Executadas (Avanço Físico)')}
          <div style="padding:9px 12px;min-height:48px;font-size:11px;line-height:1.5;white-space:pre-wrap;word-break:break-word;color:${hasAtividades ? '#0f172a' : '#64748b'};font-style:${hasAtividades ? 'normal' : 'italic'};">${atividadesContent}</div>
        </div>
      </div>
    `,
  });

  // 5. Ocorrências / Segurança / Visitas
  const hasOcorrencias = Boolean(rdo.ocorrencias && rdo.ocorrencias.trim());
  const ocorrenciasContent = hasOcorrencias
    ? escapeHtml(rdo.ocorrencias.trim())
    : 'Sem ocorrências anormais registradas nesta data.';
  blocks.push({
    id: 'ocorrencias',
    kind: 'section',
    html: `
      <div style="padding-bottom:10px;">
        <div style="border:1px solid #cbd5e1;border-radius:4px;background-color:#ffffff;">
          ${renderSectionBar('05', 'Ocorrências, Segurança do Trabalho e Visitas')}
          <div style="padding:9px 12px;min-height:38px;font-size:11px;line-height:1.5;white-space:pre-wrap;word-break:break-word;color:${hasOcorrencias ? '#0f172a' : '#64748b'};font-style:${hasOcorrencias ? 'normal' : 'italic'};">${ocorrenciasContent}</div>
        </div>
      </div>
    `,
  });

  // 6. Registro Fotográfico (em pares de 2 fotos por linha atômica)
  const fotos = rdo.fotos || [];
  if (fotos.length > 0) {
    const renderPhotoCard = (foto: (typeof fotos)[number], globalIndex: number) => {
      const figNum = String(globalIndex + 1).padStart(2, '0');
      const caption = foto.descricao?.trim() || `Registro fotográfico da obra - ${formattedDate}`;
      return `
        <div style="border:1px solid #cbd5e1;border-radius:4px;overflow:hidden;background-color:#ffffff;display:flex;flex-direction:column;">
          <div style="height:165px;background-color:#f8fafc;display:flex;align-items:center;justify-content:center;padding:4px;">
            <img src="${foto.src}" alt="Foto ${figNum}" style="max-width:100%;max-height:100%;width:auto;height:auto;display:block;border-radius:2px;" />
          </div>
          <div style="border-top:1px solid #e2e8f0;padding:6px 8px;font-size:10px;line-height:1.35;color:#1e293b;word-break:break-word;">
            <span style="font-weight:800;color:#1e3a8a;margin-right:5px;font-variant-numeric:tabular-nums;">Fig. ${figNum}</span>
            <span>${escapeHtml(caption)}</span>
          </div>
        </div>
      `;
    };

    for (let i = 0; i < fotos.length; i += 2) {
      const card1 = renderPhotoCard(fotos[i], i);
      const card2 = fotos[i + 1] ? renderPhotoCard(fotos[i + 1], i + 1) : '<div></div>';
      const rowHtml = `
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
          ${card1}
          ${card2}
        </div>
      `;

      if (i === 0) {
        blocks.push({
          id: 'photo-row-0',
          kind: 'photo-first',
          html: `
            <div style="padding-bottom:10px;">
              <div style="border:1px solid #cbd5e1;border-radius:4px;overflow:hidden;background-color:#ffffff;">
                ${renderSectionBar(
                  '06',
                  'Registro Fotográfico do Dia',
                  `${fotos.length} ${fotos.length === 1 ? 'imagem anexada' : 'imagens anexadas'}`
                )}
                <div style="padding:10px;">
                  ${rowHtml}
                </div>
              </div>
            </div>
          `,
        });
      } else {
        blocks.push({
          id: `photo-row-${i / 2}`,
          kind: 'photo-row',
          html: `
            <div style="padding-bottom:10px;">
              <div style="border:1px solid #cbd5e1;border-radius:4px;overflow:hidden;background-color:#ffffff;padding:10px;">
                ${rowHtml}
              </div>
            </div>
          `,
        });
      }
    }
  }

  // 7. Validação e Assinaturas
  const engName = rdo.engenheiro?.trim() || 'Engenheiro Responsável / Fiscalização';
  const creaLine = rdo.crea?.trim()
    ? `Engenheiro Responsável · ${rdo.crea.trim()}`
    : 'Engenheiro Responsável / Fiscalização';

  blocks.push({
    id: 'signatures',
    kind: 'signatures',
    html: `
      <div style="padding-top:18px;padding-bottom:8px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:36px;">
          <div style="text-align:center;padding-top:22px;">
            <div style="border-top:1px solid #0f172a;width:88%;margin:0 auto 5px auto;"></div>
            <div style="font-size:10.5px;font-weight:700;color:#0f172a;">Responsável pelo Preenchimento</div>
            <div style="font-size:9.5px;color:#64748b;margin-top:2px;">Controle de Campo · ${escapeHtml(formattedDate)}</div>
          </div>
          <div style="text-align:center;padding-top:22px;">
            <div style="border-top:1px solid #0f172a;width:88%;margin:0 auto 5px auto;"></div>
            <div style="font-size:10.5px;font-weight:700;color:#0f172a;">${escapeHtml(engName)}</div>
            <div style="font-size:9.5px;color:#64748b;margin-top:2px;">${escapeHtml(creaLine)}</div>
          </div>
        </div>
      </div>
    `,
  });

  return blocks;
}

/**
 * Cria o elemento HTML A4 completo (visão contínua) para compatibilidade
 */
export function createRDOPrintableElement(rdo: RDOData): HTMLElement {
  const container = document.createElement('div');
  container.style.width = '794px';
  container.style.backgroundColor = '#ffffff';
  container.style.color = '#0f172a';
  container.style.padding = '32px 38px';
  container.style.fontFamily =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
  container.style.boxSizing = 'border-box';
  container.style.lineHeight = '1.35';

  const blocks = buildReportBlocks(rdo);
  container.innerHTML = blocks.map((b) => b.html).join('');
  return container;
}

async function waitForImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll('img'));
  if (images.length === 0) return;

  await Promise.all(
    images.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
    })
  );
}

/**
 * Gera um arquivo PDF multipágina A4 com paginação inteligente (sem cortes de texto ou fotos)
 */
export async function generateRDOPDFBlob(rdo: RDOData): Promise<{ blob: Blob; filename: string }> {
  const PAGE_W = 794;
  const PAGE_H = 1123;
  const PADDING_TOP = 32;
  const PADDING_X = 38;
  const PADDING_BOTTOM = 30;
  const FOOTER_RESERVED_H = 34;
  const CONT_HEADER_RESERVED_H = 42;
  const CONTENT_W = PAGE_W - PADDING_X * 2; // 718px

  const formattedDate = formatDateBR(rdo.data);
  const reportCode = getReportCode(rdo.data);
  const blocks = buildReportBlocks(rdo);

  // Staging container para medir a altura real de cada bloco após carregar imagens
  const staging = document.createElement('div');
  staging.style.position = 'fixed';
  staging.style.top = '-99999px';
  staging.style.left = '0';
  staging.style.width = `${CONTENT_W}px`;
  staging.style.backgroundColor = '#ffffff';
  staging.style.fontFamily =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
  staging.style.boxSizing = 'border-box';
  staging.style.lineHeight = '1.35';
  staging.style.zIndex = '-9999';

  const blockElements = blocks.map((spec) => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = spec.html.trim();
    const el = wrapper.firstElementChild as HTMLElement;
    staging.appendChild(el);
    return { spec, el };
  });

  document.body.appendChild(staging);

  const pageElsToClean: HTMLElement[] = [];

  try {
    await waitForImages(staging);

    const measured = blockElements.map(({ spec, el }) => ({
      spec,
      html: el.outerHTML,
      height: Math.ceil(el.getBoundingClientRect().height),
    }));

    // Distribui blocos em páginas A4 sem quebrar nenhum bloco ao meio
    const pagesContent: Array<Array<{ spec: ReportBlockSpec; html: string }>> = [[]];
    let currentHeight = 0;

    const getMaxContentHeight = (pageIndex: number) => {
      const base = PAGE_H - PADDING_TOP - PADDING_BOTTOM - FOOTER_RESERVED_H;
      return pageIndex === 0 ? base : base - CONT_HEADER_RESERVED_H;
    };

    for (const item of measured) {
      const pageIdx = pagesContent.length - 1;
      const maxH = getMaxContentHeight(pageIdx);

      if (pagesContent[pageIdx].length > 0 && currentHeight + item.height > maxH) {
        pagesContent.push([]);
        currentHeight = 0;
      }

      // Se uma nova página começar diretamente com linhas extras de fotos, adiciona cabeçalho de continuação da seção 06
      const targetPageIdx = pagesContent.length - 1;
      if (targetPageIdx > 0 && pagesContent[targetPageIdx].length === 0 && item.spec.kind === 'photo-row') {
        const photoContHtml = `
          <div style="padding-bottom:8px;">
            <div style="border:1px solid #cbd5e1;border-radius:4px;overflow:hidden;">
              ${renderSectionBar('06', 'Registro Fotográfico do Dia (Continuação)')}
            </div>
          </div>
        `;
        pagesContent[targetPageIdx].push({
          spec: { id: `photo-cont-${targetPageIdx}`, kind: 'section', html: photoContHtml },
          html: photoContHtml,
        });
        currentHeight += 38;
      }

      pagesContent[targetPageIdx].push({ spec: item.spec, html: item.html });
      currentHeight += item.height;
    }

    const totalPages = pagesContent.length;

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      const pageEl = document.createElement('div');
      pageEl.style.position = 'fixed';
      pageEl.style.top = '-99999px';
      pageEl.style.left = '0';
      pageEl.style.width = `${PAGE_W}px`;
      pageEl.style.height = `${PAGE_H}px`;
      pageEl.style.padding = `${PADDING_TOP}px ${PADDING_X}px ${PADDING_BOTTOM}px ${PADDING_X}px`;
      pageEl.style.backgroundColor = '#ffffff';
      pageEl.style.color = '#0f172a';
      pageEl.style.fontFamily =
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
      pageEl.style.boxSizing = 'border-box';
      pageEl.style.lineHeight = '1.35';
      pageEl.style.display = 'flex';
      pageEl.style.flexDirection = 'column';
      pageEl.style.justifyContent = 'space-between';
      pageEl.style.zIndex = '-9999';

      const continuationHeaderHtml =
        pageIdx > 0
          ? `
          <div style="margin-bottom:10px;">
            <div style="height:3px;background-color:#1e3a8a;margin-bottom:7px;"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #cbd5e1;padding-bottom:6px;font-size:9.5px;color:#475569;">
              <div>
                <strong style="color:#0f172a;text-transform:uppercase;">Relatório Diário de Obra (RDO)</strong>
                <span> · ${escapeHtml(rdo.obra || 'Obra')}</span>
              </div>
              <div style="font-variant-numeric:tabular-nums;">
                <strong style="color:#1e3a8a;">${escapeHtml(reportCode)}</strong> · ${escapeHtml(formattedDate)} · Continuação
              </div>
            </div>
          </div>
        `
          : '';

      const bodyHtml = pagesContent[pageIdx].map((b) => b.html).join('');

      const footerHtml = `
        <div style="padding-top:7px;border-top:1px solid #cbd5e1;display:flex;justify-content:space-between;align-items:center;font-size:8.5px;color:#64748b;font-variant-numeric:tabular-nums;">
          <span>Relatório Diário de Obra · ${escapeHtml(rdo.obra || 'Obra')} · ${escapeHtml(formattedDate)}</span>
          <span>Página ${pageIdx + 1} de ${totalPages}</span>
        </div>
      `;

      pageEl.innerHTML = `
        <div>
          ${continuationHeaderHtml}
          ${bodyHtml}
        </div>
        ${footerHtml}
      `;

      document.body.appendChild(pageEl);
      pageElsToClean.push(pageEl);

      await waitForImages(pageEl);

      const canvas = await html2canvas(pageEl, {
        scale: 2,
        width: PAGE_W,
        height: PAGE_H,
        windowWidth: PAGE_W,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      if (pageIdx > 0) {
        pdf.addPage();
      }
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }

    const cleanObra = sanitizeFileName(rdo.obra || 'Obra');
    const filename = `RDO_${cleanObra}_${rdo.data}.pdf`;
    const blob = pdf.output('blob');

    return { blob, filename };
  } finally {
    if (staging.parentNode) {
      staging.parentNode.removeChild(staging);
    }
    for (const el of pageElsToClean) {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }
  }
}

/**
 * Baixa diretamente o arquivo PDF gerado no celular ou desktop
 */
export async function downloadRDOPDF(rdo: RDOData): Promise<string> {
  const { blob, filename } = await generateRDOPDFBlob(rdo);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 2000);
  return filename;
}

/**
 * Compartilha o PDF no WhatsApp, e-mail ou app de escolha (Nativo no celular)
 */
export async function shareRDOPDF(rdo: RDOData): Promise<boolean> {
  const { blob, filename } = await generateRDOPDFBlob(rdo);
  const file = new File([blob], filename, { type: 'application/pdf' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `RDO - ${rdo.obra} (${formatDateBR(rdo.data)})`,
        text: `Relatório Diário de Obra - ${rdo.obra} do dia ${formatDateBR(rdo.data)}`,
        files: [file],
      });
      return true;
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        console.error('Erro ao compartilhar PDF:', err);
      }
    }
  }
  return false;
}

/**
 * Disparo seguro de impressão no navegador (funciona em Desktop e Celular)
 */
export function triggerSystemPrint(): void {
  try {
    window.print();
  } catch (err) {
    console.error('Erro ao chamar window.print():', err);
  }
}
