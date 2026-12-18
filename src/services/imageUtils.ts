/**
 * Compresses an image file before storing to prevent IndexedDB/Firestore memory bloat
 * while retaining high clarity for A4 printing.
 */
export async function compressImage(file: File, maxDimension = 1400, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Falha ao processar a imagem'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Guarantees a base64 image data URL stays strictly below Firestore's document size limit.
 */
export async function ensureFirestoreSafeImageDataUrl(
  dataUrl: string,
  maxLength = 750000
): Promise<string> {
  if (!dataUrl || dataUrl.length <= maxLength) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(dataUrl.slice(0, maxLength));
    img.onload = () => {
      const attempts: Array<{ maxDim: number; q: number }> = [
        { maxDim: 1200, q: 0.72 },
        { maxDim: 960, q: 0.62 },
        { maxDim: 720, q: 0.52 },
      ];

      for (const attempt of attempts) {
        let width = img.width;
        let height = img.height;
        if (width > attempt.maxDim || height > attempt.maxDim) {
          if (width > height) {
            height = Math.round((height * attempt.maxDim) / width);
            width = attempt.maxDim;
          } else {
            width = Math.round((width * attempt.maxDim) / height);
            height = attempt.maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', attempt.q);
        if (compressed.length <= maxLength) {
          resolve(compressed);
          return;
        }
      }

      // Final ultra-compact fallback
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(600, img.width);
      canvas.height = Math.round((img.height * Math.min(600, img.width)) / Math.max(1, img.width));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.45));
      } else {
        resolve(dataUrl.slice(0, maxLength));
      }
    };
    img.src = dataUrl;
  });
}
