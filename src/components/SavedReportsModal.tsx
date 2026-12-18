import React, { useState } from 'react';
import { RDOData } from '../types';
import { downloadRDOPDF } from '../services/pdfService';
import { 
  X, 
  Search, 
  Calendar, 
  Building2, 
  Users, 
  Image as ImageIcon, 
  Printer, 
  Copy, 
  Trash2, 
  FileText,
  Download,
  Upload,
  Clock
} from 'lucide-react';

interface SavedReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedList: RDOData[];
  currentId: string;
  onSelect: (rdo: RDOData) => void;
  onDuplicateToday: (rdo: RDOData) => void;
  onDelete: (id: string) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onQuickPrint: (rdo: RDOData) => void;
  onDownloadPDF?: (rdo: RDOData) => Promise<void> | void;
  isCloudSynced?: boolean;
}

export const SavedReportsModal: React.FC<SavedReportsModalProps> = ({
  isOpen,
  onClose,
  savedList,
  currentId,
  onSelect,
  onDuplicateToday,
  onDelete,
  onExport,
  onImport,
  onQuickPrint,
  onDownloadPDF,
  isCloudSynced = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filtered = savedList.filter((rdo) => {
    const term = searchTerm.toLowerCase();
    return (
      (rdo.obra || '').toLowerCase().includes(term) ||
      (rdo.data || '').toLowerCase().includes(term) ||
      (rdo.engenheiro || '').toLowerCase().includes(term) ||
      (rdo.atividades || '').toLowerCase().includes(term)
    );
  });

  const formatDateBR = (isoDate: string) => {
    if (!isoDate) return '-';
    const parts = isoDate.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return isoDate;
  };

  const calcTotalEfetivo = (rdo: RDOData) => {
    return (rdo.efetivo || []).reduce((acc, curr) => acc + (Number(curr.qtd) || 0), 0);
  };

  return (
    <div 
      id="modal-saved-reports-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs no-print"
      onClick={onClose}
    >
      <div 
        id="modal-saved-reports-container"
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-900 text-white shadow-sm">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Histórico de RDOs Salvos</h2>
              <p className="text-xs text-slate-500">
                {savedList.length} relatório{savedList.length === 1 ? '' : 's'} {isCloudSynced ? 'sincronizado' : 'armazenado'}{savedList.length === 1 ? '' : 's'} {isCloudSynced ? 'na nuvem e no aparelho' : 'localmente'}
              </p>
            </div>
          </div>
          <button
            id="btn-close-modal"
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Actions Bar */}
        <div className="border-b border-slate-200 bg-white p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="input-search-rdo"
                type="text"
                placeholder="Buscar por obra, data, engenheiro ou atividades..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
              />
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                id="btn-export-backup"
                type="button"
                onClick={onExport}
                title="Exportar todos os relatórios em formato JSON"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exportar</span>
              </button>

              <label 
                id="btn-import-backup"
                title="Importar relatórios salvos em JSON"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-400 cursor-pointer transition"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Importar</span>
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onImport(file);
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        {/* List of Reports */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
              <FileText className="h-12 w-12 stroke-[1.5] mb-2 text-slate-300" />
              <p className="text-base font-semibold text-slate-600">Nenhum relatório encontrado</p>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                {searchTerm
                  ? 'Nenhum RDO corresponde aos termos da busca.'
                  : 'Ao preencher e salvar o relatório no formulário principal, ele ficará disponível aqui para consulta a qualquer momento.'}
              </p>
            </div>
          ) : (
            filtered.map((rdo) => {
              const isCurrent = rdo.id === currentId;
              const totalEfetivo = calcTotalEfetivo(rdo);
              const isConfirmingDelete = confirmDeleteId === rdo.id;

              return (
                <div
                  key={rdo.id}
                  id={`saved-rdo-item-${rdo.id}`}
                  className={`relative rounded-xl border p-4 transition ${
                    isCurrent
                      ? 'border-blue-500 bg-blue-50/40 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    {/* Info */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-900 text-white px-2.5 py-1 text-xs font-semibold">
                          <Calendar className="h-3 w-3" />
                          {formatDateBR(rdo.data)}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 text-slate-700 px-2 py-1 text-xs font-medium">
                          <Building2 className="h-3 w-3 text-slate-500" />
                          {rdo.obra || 'Obra sem nome'}
                        </span>

                        {isCurrent && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-300">
                            Em edição
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-slate-600 pt-1">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-semibold">Responsável</span>
                          <span className="font-medium text-slate-800 truncate block">
                            {rdo.engenheiro || 'Não informado'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-semibold">Condição</span>
                          <span className="font-medium text-slate-800 truncate block">
                            {rdo.praticabilidade?.split(' ')[0] || 'Normal'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-semibold">Efetivo</span>
                          <span className="font-medium text-slate-800 flex items-center gap-1">
                            <Users className="h-3 w-3 text-slate-400" />
                            {totalEfetivo} trabalhadores
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-semibold">Fotos</span>
                          <span className="font-medium text-slate-800 flex items-center gap-1">
                            <ImageIcon className="h-3 w-3 text-slate-400" />
                            {rdo.fotos?.length || rdo.fotoCount || 0} registro{(rdo.fotos?.length || rdo.fotoCount || 0) === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>

                      {rdo.atividades && (
                        <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                          "{rdo.atividades}"
                        </p>
                      )}

                      {/* Photo preview thumbnails if available */}
                      {rdo.fotos && rdo.fotos.length > 0 && (
                        <div className="flex gap-1.5 pt-1 overflow-x-auto pb-1">
                          {rdo.fotos.slice(0, 5).map((f, idx) => (
                            <img
                              key={f.id || idx}
                              src={f.src}
                              alt={`Thumbnail ${idx + 1}`}
                              className="h-12 w-12 rounded-md object-cover border border-slate-200"
                            />
                          ))}
                          {rdo.fotos.length > 5 && (
                            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600 border border-slate-200">
                              +{rdo.fotos.length - 5}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Actions buttons */}
                    <div className="flex sm:flex-col items-center sm:items-stretch gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <button
                        id={`btn-open-rdo-${rdo.id}`}
                        type="button"
                        onClick={() => {
                          onSelect(rdo);
                          onClose();
                        }}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 shadow-xs transition cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Abrir</span>
                      </button>

                      <button
                        id={`btn-pdf-rdo-${rdo.id}`}
                        type="button"
                        onClick={async () => {
                          try {
                            if (onDownloadPDF) {
                              await onDownloadPDF(rdo);
                            } else {
                              await downloadRDOPDF(rdo);
                            }
                          } catch (err) {
                            console.error('Erro ao baixar PDF:', err);
                          }
                        }}
                        title="Baixar Arquivo PDF diretamente"
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-emerald-700" />
                        <span className="hidden sm:inline">PDF</span>
                      </button>

                      <button
                        id={`btn-print-rdo-${rdo.id}`}
                        type="button"
                        onClick={() => {
                          onQuickPrint(rdo);
                        }}
                        title="Visualizar e Imprimir"
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Imprimir</span>
                      </button>

                      <button
                        id={`btn-dup-rdo-${rdo.id}`}
                        type="button"
                        onClick={() => {
                          onDuplicateToday(rdo);
                          onClose();
                        }}
                        title="Duplicar para a data de hoje com a mesma equipe e dados"
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Copiar p/ Hoje</span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(rdo.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-red-700"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg bg-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-300"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          id={`btn-del-rdo-${rdo.id}`}
                          type="button"
                          onClick={() => setConfirmDeleteId(rdo.id)}
                          title="Excluir este relatório"
                          className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs text-slate-500">
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>
              {isCloudSynced
                ? 'Sincronizado na sua conta Google com cópia local de segurança.'
                : 'Os relatórios ficam salvos localmente no seu navegador.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-200 px-4 py-1.5 font-semibold text-slate-700 hover:bg-slate-300 transition"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
