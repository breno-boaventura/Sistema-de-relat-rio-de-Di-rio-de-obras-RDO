import React, { useState } from 'react';
import { Printer, Download, Share2, Eye, Loader2, CheckCircle2, FileText, Smartphone } from 'lucide-react';
import { RDOData } from '../types';
import { downloadRDOPDF, shareRDOPDF, triggerSystemPrint } from '../services/pdfService';

interface PrintActionHubProps {
  rdo: RDOData;
  onSaveBackground: () => void;
  showPreview: boolean;
  onTogglePreview: () => void;
  showToast: (msg: string) => void;
}

export const PrintActionHub: React.FC<PrintActionHubProps> = ({
  rdo,
  onSaveBackground,
  showPreview,
  onTogglePreview,
  showToast,
}) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [printFallbackTriggered, setPrintFallbackTriggered] = useState(false);

  const handlePrintClick = () => {
    // 1. Salva em background sem bloquear o fluxo
    onSaveBackground();

    // 2. Dispara window.print() de forma estritamente SÍNCRONA
    // Isso garante que o navegador do celular (Android Chrome / iOS Safari)
    // reconheça o toque do usuário e não bloqueie a tela de impressão.
    triggerSystemPrint();

    // 3. Mostra opção de fallback amigável caso o celular do usuário
    // tenha bloqueado o diálogo do spooler de impressão nativo
    setTimeout(() => {
      setPrintFallbackTriggered(true);
    }, 1200);
  };

  const handleDownloadClick = async () => {
    try {
      setIsGeneratingPdf(true);
      onSaveBackground();
      showToast('Gerando PDF técnico formatado em folha A4...');
      const filename = await downloadRDOPDF(rdo);
      showToast(`PDF baixado com sucesso: ${filename}`);
      setPrintFallbackTriggered(false);
    } catch (err) {
      console.error('Erro ao gerar PDF para download:', err);
      showToast('Não foi possível gerar o arquivo PDF. Tente pelo botão Imprimir.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleShareClick = async () => {
    try {
      setIsSharing(true);
      onSaveBackground();
      showToast('Preparando PDF para compartilhamento...');
      const shared = await shareRDOPDF(rdo);
      if (shared) {
        showToast('PDF compartilhado!');
      } else {
        // Fallback se o navegador não suportar compartilhamento nativo com arquivo
        await handleDownloadClick();
      }
    } catch (err) {
      console.error('Erro ao compartilhar PDF:', err);
      await handleDownloadClick();
    } finally {
      setIsSharing(false);
    }
  };

  const canShareNatively = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <div className="mt-8 mb-8 pt-4 border-t-2 border-slate-200">
      <div className="bg-white border border-slate-300 rounded-2xl p-4 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center font-bold">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Finalizar e Gerar Relatório
              </h3>
              <p className="text-xs text-slate-500">
                Imprima em papel, gere o PDF ou envie direto pelo WhatsApp
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onTogglePreview}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg transition cursor-pointer"
            title="Pré-visualizar folha antes de imprimir"
          >
            <Eye className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden sm:inline">{showPreview ? 'Ocultar A4' : 'Visualizar A4'}</span>
          </button>
        </div>

        {/* Grade de Ações de Impressão / PDF */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Botão 1: Imprimir / Salvar em PDF do Sistema */}
          <button
            id="btn-main-print"
            type="button"
            onClick={handlePrintClick}
            className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 active:scale-[0.99] text-white font-bold text-sm sm:text-base py-3.5 px-4 shadow-sm transition cursor-pointer"
          >
            <Printer className="h-5 w-5 shrink-0" />
            <span>Imprimir / PDF do Sistema</span>
          </button>

          {/* Botão 2: Baixar Arquivo PDF Direto (Ideal para Celular) */}
          <button
            id="btn-download-pdf-direct"
            type="button"
            onClick={handleDownloadClick}
            disabled={isGeneratingPdf}
            className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white font-bold text-sm sm:text-base py-3.5 px-4 shadow-sm transition cursor-pointer disabled:opacity-60"
          >
            {isGeneratingPdf ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin shrink-0" />
                <span>Gerando Arquivo PDF...</span>
              </>
            ) : (
              <>
                <Download className="h-5 w-5 shrink-0" />
                <span>Baixar Arquivo PDF</span>
              </>
            )}
          </button>
        </div>

        {/* Ação secundária para WhatsApp/Compartilhamento no celular */}
        {canShareNatively && (
          <div className="mt-3">
            <button
              id="btn-share-pdf"
              type="button"
              onClick={handleShareClick}
              disabled={isSharing || isGeneratingPdf}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-semibold text-xs sm:text-sm py-2.5 px-4 transition cursor-pointer"
            >
              {isSharing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
                  <span>Preparando para compartilhar...</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 text-blue-800" />
                  <span>Compartilhar PDF (WhatsApp / E-mail / Drive)</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Mensagem de Ajuda para Celulares */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] sm:text-xs text-slate-600">
          <Smartphone className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <div>
            <strong>Dica para celular:</strong> Se o diálogo de impressão nativo do seu Android ou iPhone não abrir, utilize o botão verde <strong>"Baixar Arquivo PDF"</strong> para salvar o documento diretamente na pasta de downloads do seu aparelho.
          </div>
        </div>

        {/* Alerta inteligente se o usuário clicou em Imprimir e pode precisar do download direto */}
        {printFallbackTriggered && (
          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 animate-fadeIn">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-700 shrink-0" />
              <span>A janela de impressão não abriu no seu celular?</span>
            </div>
            <button
              type="button"
              onClick={handleDownloadClick}
              className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-lg text-xs transition cursor-pointer flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Clique aqui para Baixar o PDF</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
