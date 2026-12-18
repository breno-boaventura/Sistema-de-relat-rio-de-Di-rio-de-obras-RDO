import React, { useState, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { 
  RDOData, 
  EfetivoItem,
  createEmptyRDO, 
  getTodayDateString, 
  CLIMA_OPTIONS, 
  PRATICABILIDADE_OPTIONS,
  RDODefaultProfile 
} from './types';
import { 
  getAllRDOs, 
  saveRDO, 
  deleteRDO, 
  exportAllRDOsJSON, 
  importRDOsJSON 
} from './services/db';
import {
  getDefaultProfile,
  saveDefaultProfile,
  hasCustomDefaultProfile,
  getDefaultEfetivo,
  saveDefaultEfetivo,
  hasCustomDefaultEfetivo
} from './services/defaults';
import { WorkforceTable } from './components/WorkforceTable';
import { ActivitiesSection } from './components/ActivitiesSection';
import { PhotoUploadSection } from './components/PhotoUploadSection';
import { SavedReportsModal } from './components/SavedReportsModal';
import { PrintDocument } from './components/PrintDocument';
import { AndroidAppModal } from './components/AndroidAppModal';
import { DefaultSettingsModal } from './components/DefaultSettingsModal';
import { PrintActionHub } from './components/PrintActionHub';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { usePWAInstall } from './hooks/usePWAInstall';
import { triggerSystemPrint, downloadRDOPDF } from './services/pdfService';
import { 
  Printer, 
  Save, 
  PlusCircle, 
  FolderArchive, 
  CheckCircle2, 
  Building2, 
  Calendar, 
  UserCheck, 
  Award,
  Sun,
  Eye,
  AlertCircle,
  Smartphone,
  Settings2,
  BookmarkCheck,
  Sparkles,
  Download
} from 'lucide-react';

export default function App() {
  const [defaultProfile, setDefaultProfile] = useState<RDODefaultProfile>(() => getDefaultProfile());
  const [defaultEfetivo, setDefaultEfetivo] = useState<EfetivoItem[]>(() => getDefaultEfetivo());
  const [currentRDO, setCurrentRDO] = useState<RDOData>(() =>
    createEmptyRDO(getDefaultProfile(), getDefaultEfetivo())
  );
  const [savedList, setSavedList] = useState<RDOData[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [isAndroidModalOpen, setIsAndroidModalOpen] = useState(false);
  const [isDefaultSettingsModalOpen, setIsDefaultSettingsModalOpen] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Load saved RDOs from storage on mount
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const list = await getAllRDOs();
        setSavedList(list);
        if (list.length > 0) {
          // If there is an existing report for today, load it or keep empty default
          const todayRDO = list.find((item) => item.data === getTodayDateString());
          if (todayRDO) {
            setCurrentRDO(todayRDO);
            setLastSavedTime(new Date(todayRDO.updatedAt).toLocaleTimeString('pt-BR'));
          }
        }
      } catch (err) {
        console.error('Erro ao carregar RDOs do armazenamento:', err);
      }
    };
    loadInitialData();
  }, []);

  const refreshList = async () => {
    try {
      const list = await getAllRDOs();
      setSavedList(list);
    } catch (err) {
      console.error('Erro ao atualizar lista:', err);
    }
  };

  const handleSave = async (showNotification = true) => {
    setIsSaving(true);
    try {
      await saveRDO(currentRDO);
      await refreshList();
      const timeStr = new Date().toLocaleTimeString('pt-BR');
      setLastSavedTime(timeStr);
      if (showNotification) {
        showToast('Relatório salvo no histórico com sucesso!');
      }
    } catch (err) {
      console.error('Erro ao salvar:', err);
      if (showNotification) {
        showToast('Erro ao salvar o relatório.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCurrentAsDefault = () => {
    const newProfile: RDODefaultProfile = {
      obra: currentRDO.obra.trim(),
      engenheiro: currentRDO.engenheiro.trim(),
      crea: currentRDO.crea.trim(),
    };
    saveDefaultProfile(newProfile);
    setDefaultProfile(newProfile);
    showToast('Dados de identificação salvos como padrão para novos relatórios!');
  };

  const handleSaveCurrentEfetivoAsDefault = () => {
    const sanitized = currentRDO.efetivo.map((item) => ({
      ...item,
      funcao: item.funcao.trim(),
      qtd: Math.max(0, Number(item.qtd) || 0),
    }));
    saveDefaultEfetivo(sanitized);
    setDefaultEfetivo(sanitized);
    showToast('Efetivo de mão de obra salvo como padrão para novos relatórios!');
  };

  const handleNewRDO = () => {
    const currentDefaults = getDefaultProfile();
    const currentEfetivoDefaults = getDefaultEfetivo();
    const newReport = createEmptyRDO(currentDefaults, currentEfetivoDefaults);
    setCurrentRDO(newReport);
    setLastSavedTime(null);
    showToast('Novo relatório em branco iniciado com seus dados padrão.');
  };

  const handleDuplicateToday = (sourceRdo: RDOData) => {
    const duplicated: RDOData = {
      ...sourceRdo,
      id: `rdo_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      data: getTodayDateString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      // Carry forward effective workforce, contractor, and engineer; clear day photos and activities
      atividades: '',
      ocorrencias: '',
      fotos: [],
    };
    setCurrentRDO(duplicated);
    setLastSavedTime(null);
    showToast(`Novo RDO criado para hoje com base em ${sourceRdo.obra}`);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRDO(id);
      await refreshList();
      if (currentRDO.id === id) {
        setCurrentRDO(createEmptyRDO(getDefaultProfile(), getDefaultEfetivo()));
        setLastSavedTime(null);
      }
      showToast('Relatório excluído do histórico.');
    } catch (err) {
      console.error('Erro ao excluir:', err);
      showToast('Erro ao excluir o relatório.');
    }
  };

  const handleExport = async () => {
    try {
      const json = await exportAllRDOsJSON();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_rdos_${getTodayDateString()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup exportado com sucesso!');
    } catch (err) {
      console.error('Erro ao exportar:', err);
      showToast('Falha ao exportar backup.');
    }
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const count = await importRDOsJSON(text);
      await refreshList();
      showToast(`${count} relatórios importados com sucesso!`);
    } catch (err) {
      console.error('Erro ao importar:', err);
      showToast('Arquivo inválido para importação.');
    }
  };

  const handleSaveBackground = () => {
    const toSave = { ...currentRDO, updatedAt: new Date().toISOString() };
    saveRDO(toSave)
      .then(() => refreshList())
      .catch((err) => console.error('Erro ao salvar em segundo plano:', err));
  };

  const handlePrint = () => {
    // 1. Salva em background sem travar o loop de eventos
    handleSaveBackground();
    // 2. Disparo SÍNCRONO essencial para preservar a ativação de toque no celular (Android / iOS)
    triggerSystemPrint();
  };

  const handleQuickPrintFromModal = (rdo: RDOData) => {
    flushSync(() => {
      setCurrentRDO(rdo);
      setIsModalOpen(false);
    });
    triggerSystemPrint();
  };

  const handleDirectDownloadPDF = async () => {
    try {
      handleSaveBackground();
      showToast('Gerando arquivo PDF para download...');
      const filename = await downloadRDOPDF(currentRDO);
      showToast(`PDF baixado com sucesso: ${filename}`);
    } catch (err) {
      console.error('Erro ao baixar PDF:', err);
      showToast('Falha ao gerar PDF. Tente usar a opção Imprimir.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 antialiased">
      {/* PWA Mobile Banner for Android */}
      <PWAInstallBanner onOpenAndroidGuide={() => setIsAndroidModalOpen(true)} />

      {/* Toast Notification */}
      {toastMessage && (
        <div 
          id="toast-notification"
          className="fixed top-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl no-print animate-fade-in"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Screen Interactive App Layout */}
      <div className="no-print max-w-4xl mx-auto p-3 sm:p-6 pb-24">
        {/* Navigation & Quick Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <button
              id="btn-open-history"
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-400 transition"
            >
              <FolderArchive className="h-4 w-4 text-blue-900" />
              <span>Consultar RDOs Salvos</span>
              {savedList.length > 0 && (
                <span className="rounded-full bg-blue-900 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {savedList.length}
                </span>
              )}
            </button>

            <button
              id="btn-new-rdo-nav"
              type="button"
              onClick={handleNewRDO}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
            >
              <PlusCircle className="h-4 w-4 text-slate-500" />
              <span className="hidden sm:inline">Novo RDO</span>
            </button>

            <button
              id="btn-android-app"
              type="button"
              onClick={() => setIsAndroidModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs sm:text-sm font-semibold text-emerald-800 shadow-2xs hover:bg-emerald-100 transition cursor-pointer"
              title="Configurações e instalação do App Android"
            >
              <Smartphone className="h-4 w-4 text-emerald-700" />
              <span>App Android</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {lastSavedTime && (
              <span className="text-[11px] text-slate-500 hidden md:inline">
                Salvo às {lastSavedTime}
              </span>
            )}

            <button
              id="btn-save-rdo"
              type="button"
              onClick={() => handleSave(true)}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-2xs hover:bg-emerald-800 transition"
            >
              <Save className="h-4 w-4" />
              <span>{isSaving ? 'Salvando...' : 'Salvar RDO'}</span>
            </button>

            <button
              id="btn-toggle-preview"
              type="button"
              onClick={() => setShowPrintPreview(!showPrintPreview)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              title="Pré-visualizar formato da folha A4"
            >
              <Eye className="h-4 w-4 text-slate-600" />
              <span className="hidden sm:inline">{showPrintPreview ? 'Voltar ao Formulário' : 'Visualizar A4'}</span>
            </button>

            <button
              id="btn-quick-print-top"
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-2xs hover:bg-blue-800 transition cursor-pointer"
              title="Imprimir ou Salvar em PDF"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>

        {/* Header matching original: Interface do Aplicativo no Celular */}
        <div className="header-app bg-blue-900 text-white p-5 rounded-2xl mb-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight mb-1">
                RDO Mobile - Diário de Obra
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/90 font-medium">
                Preencha os dados do canteiro, tire as fotos e clique em "Imprimir / Gerar PDF".
              </p>
            </div>
          </div>
        </div>

        {/* Print Preview Modal / Banner if toggled */}
        {showPrintPreview ? (
          <div className="rounded-2xl border-2 border-blue-900 bg-white p-4 sm:p-6 shadow-md mb-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200">
              <div className="flex items-center gap-2 text-blue-900 font-bold text-sm sm:text-base">
                <Eye className="h-5 w-5 shrink-0" />
                <span>Pré-visualização do Relatório Impresso (A4)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDirectDownloadPDF}
                  className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Baixar PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="rounded-lg bg-blue-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 transition flex items-center gap-1 cursor-pointer shadow-xs"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimir Agora</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintPreview(false)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>

            {/* Embedded A4 Print Preview View */}
            <div className="overflow-x-auto bg-slate-100 p-2 sm:p-5 rounded-xl border border-slate-200">
              <div className="min-w-[640px]">
                <PrintDocument rdo={currentRDO} isPreview />
              </div>
            </div>
          </div>
        ) : null}

        {/* Interactive Form */}
        <form id="rdoForm" onSubmit={(e) => e.preventDefault()} className="space-y-4">
          {/* 1. IDENTIFICAÇÃO */}
          <div className="rounded-xl border border-slate-300 bg-white p-4 sm:p-5 shadow-xs">
            <div className="border-b-2 border-slate-100 pb-2.5 mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-blue-900 tracking-tight flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  <span>1. Identificação Geral</span>
                </h2>
                {hasCustomDefaultProfile() && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                    <BookmarkCheck className="w-3 h-3" />
                    Padrão Personalizado
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="btn-save-as-default"
                  type="button"
                  onClick={handleSaveCurrentAsDefault}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 transition cursor-pointer"
                  title="Salvar os dados digitados acima como padrão para todos os novos relatórios"
                >
                  <BookmarkCheck className="w-3.5 h-3.5 text-blue-700" />
                  <span>Salvar como Padrão</span>
                </button>

                <button
                  id="btn-manage-defaults"
                  type="button"
                  onClick={() => setIsDefaultSettingsModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  title="Configurar dados padrão dos relatórios"
                >
                  <Settings2 className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden sm:inline">Configurar Padrões</span>
                </button>
              </div>
            </div>

            {/* Aviso inteligente quando os campos diferem dos padrões salvos */}
            {(currentRDO.obra !== defaultProfile.obra ||
              currentRDO.engenheiro !== defaultProfile.engenheiro ||
              currentRDO.crea !== defaultProfile.crea) && (
              <div className="mb-3 p-2.5 bg-amber-50/90 border border-amber-200 rounded-lg text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Você alterou os dados de identificação. Deseja torná-los o padrão para novos relatórios?</span>
                </div>
                <button
                  type="button"
                  onClick={handleSaveCurrentAsDefault}
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded text-[11px] shrink-0 transition cursor-pointer"
                >
                  Salvar como Padrão
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-3">
              <div>
                <label htmlFor="obra" className="block text-xs font-bold text-slate-700 mb-1">
                  Obra / Contrato:
                </label>
                <input
                  type="text"
                  id="obra"
                  value={currentRDO.obra}
                  onChange={(e) => setCurrentRDO((prev) => ({ ...prev, obra: e.target.value }))}
                  placeholder="Nome do empreendimento ou contrato..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
                />
              </div>

              <div>
                <label htmlFor="data" className="block text-xs font-bold text-slate-700 mb-1">
                  Data do Registro:
                </label>
                <input
                  type="date"
                  id="data"
                  value={currentRDO.data}
                  onChange={(e) => setCurrentRDO((prev) => ({ ...prev, data: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="engenheiro" className="block text-xs font-bold text-slate-700 mb-1">
                  Engenheiro Responsável:
                </label>
                <input
                  type="text"
                  id="engenheiro"
                  value={currentRDO.engenheiro}
                  onChange={(e) => setCurrentRDO((prev) => ({ ...prev, engenheiro: e.target.value }))}
                  placeholder="Nome do engenheiro..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
                />
              </div>

              <div>
                <label htmlFor="crea" className="block text-xs font-bold text-slate-700 mb-1">
                  CREA / ART:
                </label>
                <input
                  type="text"
                  id="crea"
                  value={currentRDO.crea}
                  onChange={(e) => setCurrentRDO((prev) => ({ ...prev, crea: e.target.value }))}
                  placeholder="Registro no conselho e ART..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
                />
              </div>
            </div>
          </div>

          {/* 2. CLIMA E TRABALHO */}
          <div className="rounded-xl border border-slate-300 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-base font-bold text-blue-900 tracking-tight border-b-2 border-slate-100 pb-2.5 mb-3 flex items-center gap-2">
              <Sun className="h-4 w-4" />
              <span>2. Condições Climáticas e Praticabilidade</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-3">
              <div>
                <label htmlFor="climaManha" className="block text-xs font-bold text-slate-700 mb-1">
                  Clima Manhã:
                </label>
                <select
                  id="climaManha"
                  value={currentRDO.climaManha}
                  onChange={(e) => setCurrentRDO((prev) => ({ ...prev, climaManha: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 bg-white focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
                >
                  {CLIMA_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="climaTarde" className="block text-xs font-bold text-slate-700 mb-1">
                  Clima Tarde:
                </label>
                <select
                  id="climaTarde"
                  value={currentRDO.climaTarde}
                  onChange={(e) => setCurrentRDO((prev) => ({ ...prev, climaTarde: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 bg-white focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
                >
                  {CLIMA_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="praticabilidade" className="block text-xs font-bold text-slate-700 mb-1">
                Condição de Trabalho:
              </label>
              <select
                id="praticabilidade"
                value={currentRDO.praticabilidade}
                onChange={(e) => setCurrentRDO((prev) => ({ ...prev, praticabilidade: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 bg-white focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
              >
                {PRATICABILIDADE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. EFETIVO */}
          <WorkforceTable
            efetivo={currentRDO.efetivo}
            onChange={(newEfetivo) =>
              setCurrentRDO((prev) => ({ ...prev, efetivo: newEfetivo }))
            }
            defaultEfetivo={defaultEfetivo}
            hasCustomDefault={hasCustomDefaultEfetivo()}
            onSaveAsDefault={handleSaveCurrentEfetivoAsDefault}
          />

          {/* 4. ATIVIDADES DO DIA */}
          <ActivitiesSection
            value={currentRDO.atividades}
            onChange={(newAtividades) =>
              setCurrentRDO((prev) => ({ ...prev, atividades: newAtividades }))
            }
            showToast={showToast}
          />

          {/* 5. OCORRÊNCIAS */}
          <div className="rounded-xl border border-slate-300 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-base font-bold text-blue-900 tracking-tight border-b-2 border-slate-100 pb-2.5 mb-3">
              5. Ocorrências / Segurança / Visitas
            </h2>
            <textarea
              id="ocorrencias"
              rows={3}
              value={currentRDO.ocorrencias}
              onChange={(e) =>
                setCurrentRDO((prev) => ({ ...prev, ocorrencias: e.target.value }))
              }
              placeholder="Registro de paralisações, visitas de fiscalização, entrega de materiais ou acidentes..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700 transition"
            />
          </div>

          {/* 6. FOTOS DO DIA */}
          <PhotoUploadSection
            fotos={currentRDO.fotos}
            currentDate={currentRDO.data}
            onChange={(newFotos) =>
              setCurrentRDO((prev) => ({ ...prev, fotos: newFotos }))
            }
          />

          {/* PAINEL DE IMPRESSÃO, PDF E COMPARTILHAMENTO (OTIMIZADO PARA CELULAR) */}
          <PrintActionHub
            rdo={currentRDO}
            onSaveBackground={handleSaveBackground}
            showPreview={showPrintPreview}
            onTogglePreview={() => setShowPrintPreview(!showPrintPreview)}
            showToast={showToast}
          />
        </form>
      </div>

      {/* 
        DOCUMENTO EXCLUSIVO DE IMPRESSÃO 
        Renderizado em tela com classe print-only para sair idêntico ao modelo A4 técnico
      */}
      <PrintDocument rdo={currentRDO} />

      {/* Histórico e Consulta de Relatórios Salvos Modal */}
      <SavedReportsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        savedList={savedList}
        currentId={currentRDO.id}
        onSelect={(selectedRDO) => {
          setCurrentRDO(selectedRDO);
          setLastSavedTime(new Date(selectedRDO.updatedAt).toLocaleTimeString('pt-BR'));
          showToast(`Relatório de ${selectedRDO.data} carregado.`);
        }}
        onDuplicateToday={handleDuplicateToday}
        onDelete={handleDelete}
        onExport={handleExport}
        onImport={handleImport}
        onQuickPrint={handleQuickPrintFromModal}
      />

      {/* Modal Guia do App Android */}
      <AndroidAppModal
        isOpen={isAndroidModalOpen}
        onClose={() => setIsAndroidModalOpen(false)}
        onInstallPrompt={install}
        canPromptDirectInstall={isInstallable}
        isAlreadyInstalled={isInstalled}
      />

      {/* Modal Configuração de Dados Padrão */}
      <DefaultSettingsModal
        isOpen={isDefaultSettingsModalOpen}
        onClose={() => setIsDefaultSettingsModalOpen(false)}
        onSaved={(newProfile, applyToCurrent) => {
          setDefaultProfile(newProfile);
          if (applyToCurrent) {
            setCurrentRDO((prev) => ({
              ...prev,
              obra: newProfile.obra,
              engenheiro: newProfile.engenheiro,
              crea: newProfile.crea,
            }));
          }
          showToast('Dados padrão salvos! Novos relatórios virão com estas informações.');
        }}
        currentFormValues={{
          obra: currentRDO.obra,
          engenheiro: currentRDO.engenheiro,
          crea: currentRDO.crea,
        }}
      />
    </div>
  );
}
