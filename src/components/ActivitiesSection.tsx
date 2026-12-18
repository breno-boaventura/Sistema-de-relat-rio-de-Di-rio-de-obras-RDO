import React, { useState, useEffect } from 'react';
import { RecurringActivityItem } from '../types';
import {
  getRecurringActivities,
  saveRecurringActivities,
  resetRecurringActivities,
  getRecurringSectors,
  saveRecurringSectors,
  resetRecurringSectors,
} from '../services/defaults';
import {
  ClipboardList,
  Plus,
  Check,
  BookmarkPlus,
  Trash2,
  Pencil,
  X,
  RotateCcw,
  Eraser,
  MapPin,
} from 'lucide-react';

interface ActivitiesSectionProps {
  value: string;
  onChange: (newValue: string) => void;
  showToast?: (msg: string) => void;
  syncVersion?: number;
  onRecurringActivitiesSynced?: (items: RecurringActivityItem[]) => void;
  onRecurringSectorsSynced?: (sectors: string[]) => void;
}

export const ActivitiesSection: React.FC<ActivitiesSectionProps> = ({
  value,
  onChange,
  showToast,
  syncVersion = 0,
  onRecurringActivitiesSynced,
  onRecurringSectorsSynced,
}) => {
  const [recurringList, setRecurringList] = useState<RecurringActivityItem[]>(() =>
    getRecurringActivities()
  );
  const [sectors, setSectors] = useState<string[]>(() => getRecurringSectors());
  const [activeSector, setActiveSector] = useState<string>('');
  const [isManaging, setIsManaging] = useState(false);

  // Cadastro de novo setor
  const [newSectorText, setNewSectorText] = useState('');

  // Cadastro de nova atividade recorrente
  const [newActivityText, setNewActivityText] = useState('');
  const [newActivitySector, setNewActivitySector] = useState<string>('');

  // Edição inline de atividade
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [editingSector, setEditingSector] = useState('');

  useEffect(() => {
    if (syncVersion > 0) {
      setRecurringList(getRecurringActivities());
      setSectors(getRecurringSectors());
    }
  }, [syncVersion]);

  const safeValue = value || '';

  const persistActivities = (updated: RecurringActivityItem[]) => {
    const bounded = updated.slice(0, 100);
    setRecurringList(bounded);
    saveRecurringActivities(bounded);
    onRecurringActivitiesSynced?.(bounded);
  };

  const persistSectors = (updated: string[]) => {
    const bounded = updated.slice(0, 50);
    setSectors(bounded);
    saveRecurringSectors(bounded);
    onRecurringSectorsSynced?.(bounded);
  };

  // Resolve o texto final formatado com setor (quando selecionado ou fixado na atividade)
  const formatActivityEntry = (item: RecurringActivityItem, overrideSector?: string): string => {
    const cleanText = item.text.trim();
    const sectorToUse =
      overrideSector !== undefined ? overrideSector.trim() : (activeSector || item.setor || '').trim();
    return sectorToUse ? `${sectorToUse}: ${cleanText}` : cleanText;
  };

  const isEntryInserted = (formattedEntry: string): boolean => {
    if (!safeValue.trim()) return false;
    const normalizedTarget = formattedEntry.trim().toLowerCase();
    const lines = safeValue.split(/\r?\n/).map((line) =>
      line
        .trim()
        .replace(/^[-•*]\s*/, '')
        .toLowerCase()
    );
    return lines.includes(normalizedTarget);
  };

  const handleToggleInsertEntry = (formattedEntry: string) => {
    const cleanEntry = formattedEntry.trim();
    if (!cleanEntry) return;

    const lines = safeValue ? safeValue.split(/\r?\n/) : [];
    const normalizedTarget = cleanEntry.toLowerCase();

    const existingIdx = lines.findIndex(
      (line) =>
        line
          .trim()
          .replace(/^[-•*]\s*/, '')
          .toLowerCase() === normalizedTarget
    );

    if (existingIdx !== -1) {
      const updatedLines = lines.filter((_, idx) => idx !== existingIdx);
      onChange(updatedLines.join('\n').trim());
    } else {
      const bulletLine = `- ${cleanEntry}`;
      const trimmedCurrent = safeValue.trimEnd();
      const nextValue = trimmedCurrent ? `${trimmedCurrent}\n${bulletLine}` : bulletLine;
      onChange(nextValue);
    }
  };

  const handleAddSector = () => {
    const trimmed = newSectorText.trim();
    if (!trimmed) return;

    const exists = sectors.some((s) => s.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      showToast?.('Este setor já está cadastrado.');
      return;
    }

    const updated = [...sectors, trimmed];
    persistSectors(updated);
    setActiveSector(trimmed);
    setNewSectorText('');
    showToast?.(`Setor "${trimmed}" cadastrado e selecionado!`);
  };

  const handleRemoveSector = (sectorToRemove: string) => {
    const updated = sectors.filter((s) => s !== sectorToRemove);
    persistSectors(updated);
    if (activeSector === sectorToRemove) {
      setActiveSector('');
    }
    if (newActivitySector === sectorToRemove) {
      setNewActivitySector('');
    }
  };

  const handleResetSectors = () => {
    const defaults = resetRecurringSectors();
    setSectors(defaults);
    setActiveSector('');
    onRecurringSectorsSynced?.(defaults);
    showToast?.('Setores padrão restaurados.');
  };

  const handleAddRecurring = (alsoInsert = false) => {
    const trimmed = newActivityText.trim();
    if (!trimmed) return;

    const chosenSector = newActivitySector.trim() || undefined;
    const duplicate = recurringList.some(
      (item) =>
        item.text.toLowerCase() === trimmed.toLowerCase() &&
        (item.setor || '').toLowerCase() === (chosenSector || '').toLowerCase()
    );

    if (duplicate) {
      const existingEntry = formatActivityEntry(
        { id: '', text: trimmed, setor: chosenSector },
        chosenSector || activeSector
      );
      if (alsoInsert && !isEntryInserted(existingEntry)) {
        handleToggleInsertEntry(existingEntry);
      }
      showToast?.('Esta atividade já está cadastrada na lista recorrente.');
      return;
    }

    const newItem: RecurringActivityItem = {
      id: `rec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      text: trimmed,
      ...(chosenSector ? { setor: chosenSector } : {}),
    };

    persistActivities([...recurringList, newItem]);
    if (alsoInsert) {
      const formatted = formatActivityEntry(newItem, chosenSector ?? activeSector);
      if (!isEntryInserted(formatted)) {
        handleToggleInsertEntry(formatted);
      }
    }
    setNewActivityText('');
    showToast?.(
      alsoInsert
        ? 'Atividade cadastrada e inserida no relatório!'
        : 'Atividade recorrente cadastrada!'
    );
  };

  const handleStartEdit = (item: RecurringActivityItem) => {
    setEditingId(item.id);
    setEditingText(item.text);
    setEditingSector(item.setor || '');
  };

  const handleSaveEdit = () => {
    if (!editingId) return;
    const trimmed = editingText.trim();
    if (!trimmed) return;
    const trimmedSector = editingSector.trim() || undefined;

    const updated = recurringList.map((item) =>
      item.id === editingId ? { ...item, text: trimmed, setor: trimmedSector } : item
    );
    persistActivities(updated);
    setEditingId(null);
    setEditingText('');
    setEditingSector('');
    showToast?.('Atividade recorrente atualizada.');
  };

  const handleDeleteRecurring = (id: string) => {
    const updated = recurringList.filter((item) => item.id !== id);
    persistActivities(updated);
    if (editingId === id) {
      setEditingId(null);
      setEditingText('');
      setEditingSector('');
    }
  };

  const handleResetSuggestions = () => {
    const defaults = resetRecurringActivities();
    setRecurringList(defaults);
    onRecurringActivitiesSynced?.(defaults);
    showToast?.('Sugestões padrão de atividades restauradas.');
  };

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-4 sm:p-5 shadow-xs">
      {/* Cabeçalho da Seção */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-100 pb-2.5 mb-3">
        <h2 className="text-base font-bold text-blue-900 tracking-tight flex items-center gap-2">
          <ClipboardList className="h-4 w-4 shrink-0" />
          <span>4. Atividades Executadas (Avanço Físico)</span>
        </h2>

        <button
          id="btn-toggle-recurring-activities"
          type="button"
          onClick={() => setIsManaging((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer ${
            isManaging
              ? 'border-blue-800 bg-blue-900 text-white hover:bg-blue-800'
              : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
          }`}
        >
          {isManaging ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Concluir Cadastro</span>
            </>
          ) : (
            <>
              <BookmarkPlus className="w-3.5 h-3.5 text-blue-700" />
              <span>Cadastrar Setores / Atividades</span>
            </>
          )}
        </button>
      </div>

      {/* Painel de Cadastro e Gerenciamento de Setores e Atividades Recorrentes */}
      {isManaging && (
        <div
          id="recurring-activities-manager"
          className="mb-4 rounded-xl border border-blue-200 bg-slate-50 p-3.5 sm:p-4 space-y-4"
        >
          {/* Bloco A: Cadastro de Setores da Obra */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-800" />
                <span>1. Cadastrar Setores / Frentes de Serviço</span>
              </div>
              <button
                type="button"
                onClick={handleResetSectors}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-blue-800 transition cursor-pointer"
                title="Restaurar setores padrão"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar setores</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mb-2">
              Cadastre os locais ou pavimentos da obra (ex: Bloco A, 2º Pavimento, Garagem, Laje L2).
            </p>
            <div className="flex flex-col sm:flex-row gap-2 mb-2.5">
              <input
                id="input-new-sector"
                type="text"
                value={newSectorText}
                onChange={(e) => setNewSectorText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSector();
                  }
                }}
                placeholder="Nome do setor (ex: Bloco B, Subsolo, Apartamento 301...)"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />
              <button
                id="btn-add-sector"
                type="button"
                onClick={handleAddSector}
                disabled={!newSectorText.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-50 transition cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Adicionar Setor</span>
              </button>
            </div>

            {sectors.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {sectors.map((sec) => (
                  <div
                    key={sec}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white pl-2.5 pr-1 py-1 text-xs font-medium text-slate-700"
                  >
                    <span>{sec}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSector(sec)}
                      className="p-0.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title={`Remover setor ${sec}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bloco B: Cadastro de Nova Atividade Recorrente */}
          <div className="pt-3 border-t border-slate-200">
            <div className="text-xs font-bold text-slate-800 mb-1">
              2. Cadastrar nova atividade recorrente
            </div>
            <p className="text-[11px] text-slate-500 mb-2">
              Você pode vincular a atividade a um setor específico ou deixá-la livre para escolher o setor na hora de preencher.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                id="input-new-recurring-activity"
                type="text"
                value={newActivityText}
                onChange={(e) => setNewActivityText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddRecurring(true);
                  }
                }}
                placeholder="Ex: Concretagem de pilares, Reboco interno..."
                className="sm:col-span-6 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
              />

              <select
                id="select-new-recurring-sector"
                value={newActivitySector}
                onChange={(e) => setNewActivitySector(e.target.value)}
                className="sm:col-span-4 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
                title="Setor padrão para esta atividade (opcional)"
              >
                <option value="">Escolher setor na hora</option>
                {sectors.map((sec) => (
                  <option key={sec} value={sec}>
                    Setor: {sec}
                  </option>
                ))}
              </select>

              <button
                id="btn-add-recurring-activity"
                type="button"
                onClick={() => handleAddRecurring(true)}
                disabled={!newActivityText.trim()}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-900 px-3 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition cursor-pointer"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Cadastrar</span>
              </button>
            </div>
          </div>

          {/* Bloco C: Lista de atividades cadastradas */}
          <div className="pt-3 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700">
                Atividades salvas ({recurringList.length}) — toque para inserir ou editar
              </span>
              <button
                type="button"
                onClick={handleResetSuggestions}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-blue-800 transition cursor-pointer"
                title="Restaurar lista inicial de sugestões"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar sugestões</span>
              </button>
            </div>

            {recurringList.length > 0 ? (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                {recurringList.map((item) => {
                  const formattedEntry = formatActivityEntry(item);
                  const inserted = isEntryInserted(formattedEntry);
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition ${
                        inserted
                          ? 'border-emerald-400 bg-emerald-50/70'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      {editingId === item.id ? (
                        <div className="flex flex-1 flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveEdit();
                              } else if (e.key === 'Escape') {
                                setEditingId(null);
                                setEditingText('');
                                setEditingSector('');
                              }
                            }}
                            className="flex-1 min-w-[160px] rounded border border-blue-400 px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-700"
                            autoFocus
                          />
                          <select
                            value={editingSector}
                            onChange={(e) => setEditingSector(e.target.value)}
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-700"
                          >
                            <option value="">Sem setor fixo</option>
                            {sectors.map((sec) => (
                              <option key={sec} value={sec}>
                                {sec}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={handleSaveEdit}
                            className="p-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
                            title="Salvar edição"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditingText('');
                              setEditingSector('');
                            }}
                            className="p-1.5 rounded-md bg-slate-200 text-slate-700 hover:bg-slate-300 transition cursor-pointer"
                            title="Cancelar edição"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleInsertEntry(formattedEntry)}
                            className="flex-1 flex items-center gap-2 text-left py-1 text-xs font-medium text-slate-800 hover:text-blue-900 cursor-pointer"
                            title={
                              inserted
                                ? 'Clique para remover do relatório atual'
                                : 'Clique para inserir no relatório atual'
                            }
                          >
                            {inserted ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            ) : (
                              <Plus className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                            )}
                            <span className="break-words">
                              {item.setor && (
                                <span className="font-bold text-blue-900 mr-1">
                                  {item.setor} ·
                                </span>
                              )}
                              {item.text}
                            </span>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(item)}
                              className="h-8 w-8 rounded-md text-slate-500 hover:text-blue-800 hover:bg-blue-50 inline-flex items-center justify-center transition cursor-pointer"
                              title="Editar atividade"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRecurring(item.id)}
                              className="h-8 w-8 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center transition cursor-pointer"
                              title="Excluir atividade"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic py-2">
                Nenhuma atividade recorrente cadastrada. Use o campo acima para adicionar.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Seletor de Setor Ativo + Barra de Inserção Rápida com 1 Clique */}
      {recurringList.length > 0 && (
        <div className="mb-3 space-y-2.5">
          {/* Escolha rápida do setor onde a atividade está sendo executada */}
          {sectors.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-800 shrink-0" />
                <span>Setor em execução (opcional):</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveSector('')}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    activeSector === ''
                      ? 'bg-blue-900 text-white border-blue-900 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Sem setor / Padrão
                </button>
                {sectors.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setActiveSector(sec)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      activeSector === sec
                        ? 'bg-blue-900 text-white border-blue-900 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {sec}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="text-[11px] font-semibold text-slate-500 mb-1.5">
              {activeSector
                ? `Toque na atividade para lançar em "${activeSector}":`
                : 'Toque em uma atividade para inserir ou remover do relatório:'}
            </div>
            <div className="flex flex-wrap gap-2">
              {recurringList.map((item) => {
                const formattedEntry = formatActivityEntry(item);
                const inserted = isEntryInserted(formattedEntry);
                const showItemSectorLabel = !activeSector && !!item.setor;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleToggleInsertEntry(formattedEntry)}
                    className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium text-left transition active:scale-[0.98] cursor-pointer ${
                      inserted
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-2xs'
                        : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-blue-400 hover:bg-blue-50/70'
                    }`}
                  >
                    {inserted ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    ) : (
                      <Plus className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                    )}
                    <span>
                      {showItemSectorLabel && (
                        <span className="font-bold text-blue-900 mr-1">{item.setor} ·</span>
                      )}
                      {item.text}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Campo de Texto Principal */}
      <textarea
        id="atividades"
        rows={4}
        value={safeValue}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ex: 2º Pavimento: Execução de alvenaria de vedação..."
        className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
      />

      {safeValue.trim().length > 0 && (
        <div className="mt-1.5 flex justify-end">
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-red-600 transition cursor-pointer"
          >
            <Eraser className="w-3 h-3" />
            <span>Limpar texto</span>
          </button>
        </div>
      )}
    </div>
  );
};
