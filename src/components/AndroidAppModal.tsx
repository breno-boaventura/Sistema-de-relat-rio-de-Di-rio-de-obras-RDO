import { X, Smartphone, Download, CheckCircle2, ShieldCheck, WifiOff, FileDown, ExternalLink } from 'lucide-react';

interface AndroidAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInstallPrompt?: () => Promise<boolean>;
  canPromptDirectInstall?: boolean;
  isAlreadyInstalled?: boolean;
}

export function AndroidAppModal({
  isOpen,
  onClose,
  onInstallPrompt,
  canPromptDirectInstall,
  isAlreadyInstalled,
}: AndroidAppModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full hover:bg-white/10 transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center border border-white/20">
              <Smartphone className="w-7 h-7 text-amber-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Aplicativo Android (RDO)</h2>
              <p className="text-blue-200 text-xs">Instalação e uso como aplicativo móvel no Android</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-slate-700 text-sm leading-relaxed">
          {/* Status Badge */}
          {isAlreadyInstalled ? (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-semibold">O aplicativo já está instalado!</strong>
                <span className="text-xs text-emerald-700">
                  Você está executando o RDO diretamente como app standalone no seu dispositivo.
                </span>
              </div>
            </div>
          ) : (
            canPromptDirectInstall && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Download className="w-6 h-6 text-blue-700 shrink-0" />
                  <div>
                    <strong className="block font-bold text-blue-900">Instalação Automática</strong>
                    <span className="text-xs text-blue-700">Instale no seu celular Android com 1 clique.</span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    onInstallPrompt?.();
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg shadow transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Instalar no Android
                </button>
              </div>
            )
          )}

          {/* Método 1: Instalação Direta via Navegador */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-2">
              <span className="w-6 h-6 rounded-full bg-blue-700 text-white text-xs flex items-center justify-center font-bold">1</span>
              Como Instalar no seu Celular Android (Nativo WebAPK)
            </h3>
            <p className="text-slate-600 mb-3 text-xs">
              O sistema Android suporta instalação nativa com ícone na tela inicial, sem barra de navegação e com splash screen:
            </p>
            <ol className="list-decimal list-inside space-y-2 text-xs text-slate-700">
              <li className="pl-1">Abra este link no navegador <strong>Google Chrome</strong> do seu celular Android.</li>
              <li className="pl-1">Toque no menu de <strong>3 pontinhos (⋮)</strong> no canto superior direito.</li>
              <li className="pl-1">
                Selecione a opção <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.
              </li>
              <li className="pl-1">
                Confirme em <strong>"Instalar"</strong>. O Android criará o ícone do <strong>RDO Obra</strong> na sua gaveta de aplicativos!
              </li>
            </ol>
          </div>

          {/* Benefícios no Celular de Obra */}
          <div className="border border-slate-200 rounded-xl p-4">
            <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-700" />
              Recursos ativos para uso em campo:
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white rounded-lg border border-slate-100 flex items-start gap-2 shadow-xs">
                <WifiOff className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-800">100% Offline</strong>
                  <span className="text-slate-500">Funciona sem sinal de internet nos canteiros de obra.</span>
                </div>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-100 flex items-start gap-2 shadow-xs">
                <Smartphone className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-800">Câmera e Fotos</strong>
                  <span className="text-slate-500">Tire fotos direto da câmera do celular ou da galeria.</span>
                </div>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-100 flex items-start gap-2 shadow-xs">
                <FileDown className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-800">PDF & Impressão</strong>
                  <span className="text-slate-500">Gere PDF técnico A4 ou imprima direto via Wi-Fi do celular.</span>
                </div>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-100 flex items-start gap-2 shadow-xs">
                <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-slate-800">Memória Permanente</strong>
                  <span className="text-slate-500">RDOs salvos no armazenamento interno do celular (IndexedDB).</span>
                </div>
              </div>
            </div>
          </div>

          {/* Método 2: Para Desenvolvedores e Publicação na Play Store (.APK / .AAB) */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-2">
              <span className="w-6 h-6 rounded-full bg-slate-700 text-white text-xs flex items-center justify-center font-bold">2</span>
              Gerar Pacote .APK / .AAB (Para Play Store ou Envio)
            </h3>
            <p className="text-slate-600 text-xs mb-3">
              Como esta aplicação já possui <strong>Web Manifest</strong>, ícones maskable, Service Worker e meta tags de aplicativo configurados, você pode gerar um arquivo <strong>.APK instalável</strong> ou <strong>.AAB para a Google Play Store</strong> em minutos:
            </p>
            <div className="space-y-2 text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200">
              <p>
                <strong>Opção A (Sem código - PWA Builder da Microsoft):</strong>
                <br />
                Acesse <a href="https://www.pwabuilder.com" target="_blank" rel="noreferrer" className="text-blue-600 underline font-medium inline-flex items-center gap-1">pwabuilder.com <ExternalLink className="w-3 h-3" /></a>, cole o endereço desta aplicação e clique em <em>Package for Android</em> para baixar o pacote APK/AAB pronto.
              </p>
              <p>
                <strong>Opção B (Google Bubblewrap CLI / TWA):</strong>
                <br />
                Utilize o comando oficial do Google: <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-800">npx @bubblewrap/cli init --manifest=URL/manifest.webmanifest</code> para compilar um APK assinado.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            Entendido, fechar
          </button>
        </div>
      </div>
    </div>
  );
}
