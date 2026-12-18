import React, { useRef, useState } from 'react';
import { FotoItem } from '../types';
import { compressImage } from '../services/imageUtils';
import { Camera, Upload, Trash2, Loader2, ImagePlus } from 'lucide-react';

interface PhotoUploadSectionProps {
  fotos: FotoItem[];
  currentDate: string;
  onChange: (fotos: FotoItem[]) => void;
}

export const PhotoUploadSection: React.FC<PhotoUploadSectionProps> = ({
  fotos,
  currentDate,
  onChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const getFormattedDate = () => {
    if (!currentDate) return new Date().toLocaleDateString('pt-BR');
    const parts = currentDate.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return new Date().toLocaleDateString('pt-BR');
  };

  const processFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    if (fotos.length >= 30) {
      return;
    }
    setIsProcessing(true);

    try {
      const newFotos: FotoItem[] = [];
      const defaultDateStr = getFormattedDate();
      const remainingSlots = Math.max(0, 30 - fotos.length);

      for (let i = 0; i < files.length && newFotos.length < remainingSlots; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;

        try {
          const compressedDataUrl = await compressImage(file, 1400, 0.78);
          newFotos.push({
            id: `foto_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 6)}`,
            src: compressedDataUrl,
            descricao: `Foto registro da obra - ${defaultDateStr}`,
          });
        } catch (err) {
          console.error('Erro ao processar imagem:', err);
        }
      }

      if (newFotos.length > 0) {
        onChange([...fotos, ...newFotos]);
      }
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  };

  const handleCaptionChange = (index: number, newCaption: string) => {
    const updated = [...fotos];
    updated[index] = { ...updated[index], descricao: newCaption };
    onChange(updated);
  };

  const handleRemoveFoto = (index: number) => {
    const updated = fotos.filter((_, i) => i !== index);
    onChange(updated);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      processFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-4 sm:p-5 shadow-xs">
      <div className="flex items-center justify-between border-b-2 border-slate-100 pb-2.5 mb-3">
        <h2 className="text-base font-bold text-blue-900 tracking-tight">
          6. Registro Fotográfico do Dia
        </h2>
        <span className="text-xs font-semibold text-slate-500">
          {fotos.length} foto{fotos.length === 1 ? '' : 's'} anexada{fotos.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Upload Zone (Screen only) */}
      <div
        id="photo-upload-zone"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`no-print flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition ${
          isDragging
            ? 'border-blue-700 bg-blue-50/70 scale-[0.99]'
            : 'border-slate-300 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-400'
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-900 mb-2">
          {isProcessing ? (
            <Loader2 className="h-6 w-6 animate-spin text-blue-900" />
          ) : (
            <Camera className="h-6 w-6 text-blue-900" />
          )}
        </div>

        <p className="text-sm font-bold text-slate-800">
          {isProcessing
            ? 'Otimizando e anexando fotos...'
            : '📷 Clique para tirar foto ou selecionar da galeria'}
        </p>
        <p className="text-xs text-slate-500 mt-1 max-w-md">
          Arraste imagens aqui ou selecione arquivos do seu dispositivo. Suporta múltiplas fotos.
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            disabled={isProcessing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-300 transition"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Adicionar Fotos</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              cameraInputRef.current?.click();
            }}
            disabled={isProcessing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 transition"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Abrir Câmera</span>
          </button>
        </div>

        {/* Hidden inputs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {/* Preview / Grid de Fotos */}
      {fotos.length > 0 ? (
        <div id="fotoContainer" className="preview-grid grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          {fotos.map((foto, index) => (
            <div
              key={foto.id || index}
              className="preview-item relative rounded-lg border border-slate-300 p-2 bg-white flex flex-col justify-between shadow-2xs group"
            >
              {/* Delete button (Screen only) */}
              <button
                type="button"
                onClick={() => handleRemoveFoto(index)}
                title="Remover foto"
                className="no-print absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-red-600 transition shadow-sm"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>

              <div className="w-full bg-slate-100 rounded-md overflow-hidden flex items-center justify-center mb-2">
                <img
                  src={foto.src}
                  alt={`Foto registro ${index + 1}`}
                  className="w-full h-44 object-cover sm:object-contain rounded-md"
                />
              </div>

              {/* Caption input on screen */}
              <div className="no-print mt-1">
                <input
                  id={`input-foto-legenda-${index}`}
                  type="text"
                  value={foto.descricao}
                  onChange={(e) => handleCaptionChange(index, e.target.value)}
                  placeholder="Legenda da foto..."
                  className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs text-center text-slate-800 focus:border-blue-700 focus:outline-none"
                />
              </div>

              {/* Static Caption for print */}
              <div className="print-only hidden text-center text-[8.5pt] text-black pt-1">
                {foto.descricao || 'Foto de acompanhamento da obra'}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="no-print mt-3 text-center py-4 text-xs text-slate-400">
          Nenhuma foto anexada ainda. Adicione fotos para compor o relatório técnico.
        </div>
      )}
    </div>
  );
};
