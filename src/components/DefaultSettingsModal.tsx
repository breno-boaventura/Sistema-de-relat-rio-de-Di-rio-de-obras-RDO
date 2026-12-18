import { useState, useEffect } from 'react';
import { X, BookmarkCheck, RotateCcw, Building2, UserCheck, Award, Info } from 'lucide-react';
import { RDODefaultProfile, INITIAL_DEFAULT_PROFILE } from '../types';
import { getDefaultProfile, saveDefaultProfile, resetDefaultProfile } from '../services/defaults';

interface DefaultSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (newProfile: RDODefaultProfile, applyToCurrent: boolean) => void;
  currentFormValues?: {
    obra: string;
    engenheiro: string;
    crea: string;
  };
}

export function DefaultSettingsModal({
  isOpen,
  onClose,
  onSaved,
  currentFormValues,
}: DefaultSettingsModalProps) {
  const [profile, setProfile] = useState<RDODefaultProfile>(INITIAL_DEFAULT_PROFILE);
  const [applyToCurrent, setApplyToCurrent] = useState(true);

  useEffect(() => {
    if (isOpen) {
      const saved = getDefaultProfile();
      setProfile(saved);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    saveDefaultProfile(profile);
    onSaved(profile, applyToCurrent);
    onClose();
  };

  const handleReset = () => {
    if (window.confirm('Deseja realmente restaurar os dados padrão de fábrica originais?')) {
      const reset = resetDefaultProfile();
      setProfile(reset);
      onSaved(reset, applyToCurrent);
      onClose();
    }
  };

  const handleUseCurrentValues = () => {
    if (currentFormValues) {
      setProfile({
        obra: currentFormValues.obra || '',
        engenheiro: currentFormValues.engenheiro || '',
        crea: currentFormValues.crea || '',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white p-5 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center border border-white/20">
              <BookmarkCheck className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Configurar Dados Padrão (Item 1)</h2>
              <p className="text-blue-200 text-xs">
                Defina os dados que já virão pré-preenchidos em todos os novos RDOs
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-4 text-slate-700 text-sm">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 flex items-start gap-3 text-xs text-blue-900">
            <Info className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
            <div>
              Ao salvar, sempre que você clicar em <strong>"Novo RDO"</strong> ou abrir o aplicativo no celular, estes campos virão automaticamente com as suas informações salvas.
            </div>
          </div>

          {currentFormValues && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleUseCurrentValues}
                className="text-xs text-blue-700 hover:text-blue-900 font-semibold underline flex items-center gap-1 cursor-pointer"
              >
                Puxar o que já digitei no formulário agora
              </button>
            </div>
          )}

          <div className="space-y-3.5">
            <div>
              <label htmlFor="default-obra" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                Obra / Contrato Padrão:
              </label>
              <input
                id="default-obra"
                type="text"
                value={profile.obra}
                onChange={(e) => setProfile({ ...profile, obra: e.target.value })}
                placeholder="Ex: Residencial Fontana, Reforma Hospitalar, Loteamento..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
              />
            </div>

            <div>
              <label htmlFor="default-engenheiro" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                Engenheiro Responsável Padrão:
              </label>
              <input
                id="default-engenheiro"
                type="text"
                value={profile.engenheiro}
                onChange={(e) => setProfile({ ...profile, engenheiro: e.target.value })}
                placeholder="Ex: Eng. Breno Boaventura..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
              />
            </div>

            <div>
              <label htmlFor="default-crea" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-slate-500" />
                CREA / ART Padrão:
              </label>
              <input
                id="default-crea"
                type="text"
                value={profile.crea}
                onChange={(e) => setProfile({ ...profile, crea: e.target.value })}
                placeholder="Ex: CREA-DF 33170/D-DF..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={applyToCurrent}
                onChange={(e) => setApplyToCurrent(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-700 h-4 w-4"
              />
              <span>Atualizar também os campos do RDO aberto agora na tela</span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 text-xs text-slate-500 hover:text-red-700 font-medium transition-colors flex items-center gap-1 cursor-pointer"
            title="Voltar aos valores originais de fábrica"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Fábrica</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <BookmarkCheck className="w-4 h-4 text-emerald-300" />
              <span>Salvar Dados Padrão</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
