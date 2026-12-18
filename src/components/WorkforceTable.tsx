import React, { useState } from 'react';
import { EfetivoItem } from '../types';
import { Plus, Minus, UserPlus, Trash2, BookmarkCheck, Sparkles, Users } from 'lucide-react';

interface WorkforceTableProps {
  efetivo: EfetivoItem[];
  onChange: (efetivo: EfetivoItem[]) => void;
  defaultEfetivo?: EfetivoItem[];
  hasCustomDefault?: boolean;
  onSaveAsDefault?: () => void;
}

export const WorkforceTable: React.FC<WorkforceTableProps> = ({
  efetivo,
  onChange,
  defaultEfetivo,
  hasCustomDefault = false,
  onSaveAsDefault,
}) => {
  const [newFuncaoName, setNewFuncaoName] = useState('');
  const [isAddingNew, setIsAddingNew] = useState(false);

  const handleQtdChange = (index: number, newQtd: number) => {
    const safeQtd = Math.max(0, isNaN(newQtd) ? 0 : newQtd);
    const updated = [...efetivo];
    updated[index] = { ...updated[index], qtd: safeQtd };
    onChange(updated);
  };

  const handleAddCustomFuncao = () => {
    if (!newFuncaoName.trim()) return;
    const newItem: EfetivoItem = {
      id: `custom_${Date.now()}`,
      funcao: newFuncaoName.trim(),
      qtd: 1,
    };
    onChange([...efetivo, newItem]);
    setNewFuncaoName('');
    setIsAddingNew(false);
  };

  const handleRemoveFuncao = (index: number) => {
    const updated = efetivo.filter((_, i) => i !== index);
    onChange(updated);
  };

  const totalWorkers = efetivo.reduce((acc, curr) => acc + (Number(curr.qtd) || 0), 0);

  const isEfetivoModified =
    !!defaultEfetivo &&
    (efetivo.length !== defaultEfetivo.length ||
      efetivo.some((item, idx) => {
        const def = defaultEfetivo[idx];
        return (
          !def ||
          item.funcao.trim() !== def.funcao.trim() ||
          Number(item.qtd) !== Number(def.qtd)
        );
      }));

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-4 sm:p-5 shadow-xs transition-shadow">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-100 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-blue-900 tracking-tight flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0" />
            <span>3. Controle de Efetivo (Mão de Obra)</span>
          </h2>
          {hasCustomDefault && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
              <BookmarkCheck className="w-3 h-3" />
              Padrão Personalizado
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800 border border-blue-200">
            Total: {totalWorkers} trabalhador{totalWorkers === 1 ? '' : 'es'}
          </span>

          {onSaveAsDefault && (
            <button
              id="btn-save-efetivo-as-default"
              type="button"
              onClick={onSaveAsDefault}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 transition cursor-pointer no-print"
              title="Salvar as funções e quantidades atuais como padrão para todos os novos relatórios"
            >
              <BookmarkCheck className="w-3.5 h-3.5 text-blue-700" />
              <span>Salvar como Padrão</span>
            </button>
          )}
        </div>
      </div>

      {/* Aviso inteligente quando o efetivo difere do padrão salvo */}
      {isEfetivoModified && onSaveAsDefault && (
        <div className="mb-3 p-2.5 bg-amber-50/90 border border-amber-200 rounded-lg text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Você alterou o efetivo de mão de obra. Deseja torná-lo o padrão para novos relatórios?</span>
          </div>
          <button
            type="button"
            onClick={onSaveAsDefault}
            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded text-[11px] shrink-0 transition cursor-pointer"
          >
            Salvar como Padrão
          </button>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border border-slate-300 bg-slate-100 text-slate-700">
              <th className="p-2.5 font-semibold text-xs uppercase tracking-wider">Função</th>
              <th className="p-2.5 font-semibold text-xs uppercase tracking-wider text-center w-36">Qtd</th>
              <th className="p-2.5 font-semibold text-xs uppercase tracking-wider text-center w-12 no-print">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {efetivo.map((item, index) => (
              <tr key={item.id || index} className="hover:bg-slate-50/75 transition-colors">
                <td className="p-2.5 text-slate-800 font-medium text-sm">
                  {item.funcao}
                </td>
                <td className="p-2.5 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleQtdChange(index, item.qtd - 1)}
                      className="no-print h-7 w-7 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center transition active:scale-95"
                      title="Diminuir"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <input
                      id={`input-efetivo-${index}`}
                      type="number"
                      min="0"
                      value={item.qtd}
                      onChange={(e) => handleQtdChange(index, parseInt(e.target.value, 10))}
                      className="w-14 rounded-md border border-slate-300 px-1 py-1 text-center font-bold text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleQtdChange(index, item.qtd + 1)}
                      className="no-print h-7 w-7 rounded-md bg-blue-100 text-blue-800 hover:bg-blue-200 flex items-center justify-center transition active:scale-95"
                      title="Aumentar"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </td>
                <td className="p-2.5 text-center no-print">
                  <button
                    type="button"
                    onClick={() => handleRemoveFuncao(index)}
                    title="Remover linha"
                    className="h-7 w-7 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Custom Role Controls */}
      <div className="mt-3 pt-2 border-t border-slate-100 no-print">
        {isAddingNew ? (
          <div className="flex items-center gap-2">
            <input
              id="input-new-funcao"
              type="text"
              placeholder="Nome da função (ex: Pintor, Azulejista...)"
              value={newFuncaoName}
              onChange={(e) => setNewFuncaoName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomFuncao();
                }
              }}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-700 focus:outline-none"
              autoFocus
            />
            <button
              type="button"
              onClick={handleAddCustomFuncao}
              className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 transition"
            >
              Adicionar
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAddingNew(false);
                setNewFuncaoName('');
              }}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            id="btn-add-funcao-row"
            type="button"
            onClick={() => setIsAddingNew(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:text-blue-700 transition"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>+ Adicionar outra função / especialidade</span>
          </button>
        )}
      </div>
    </div>
  );
};
