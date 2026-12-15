/**
 * Comprime imagens no navegador antes do envio mantendo a proporção original.
 */
export async function compressImage(file, maxWidth = 1920, quality = 0.85) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;

      if (width <= maxWidth && height <= maxWidth && file.size < 900 * 1024) {
        resolve(file);
        return;
      }

      if (width > height) {
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
      } else {
        if (height > maxWidth) {
          width = Math.round((width * maxWidth) / height);
          height = maxWidth;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const cleanName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
          resolve(new File([blob], cleanName, { type: 'image/jpeg', lastModified: Date.now() }));
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };

    img.src = url;
  });
}

/**
 * Redimensiona proporcionalmente via Cloudinary para a grade mobile
 * (c_limit preserva 100% da proporção original sem cortes nem bordas, e f_auto converte HEIC de iPhone para WebP/JPG).
 */
export function getThumbnailUrl(url, mediaType = 'photo') {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  if (mediaType === 'photo') {
    return url.replace('/upload/', '/upload/c_limit,w_900,q_auto,f_auto/');
  }
  return url;
}

/**
 * URL em alta definição (Full HD) para Telão e Lightbox:
 * mantém a proporção original sem cortes e converte formatos como .heic (iPhone)
 * para formato compatível com qualquer navegador ou TV.
 */
export function getDisplayImageUrl(url) {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  return url.replace('/upload/', '/upload/c_limit,w_1920,q_auto,f_auto/');
}

/**
 * Limpa o @ ou URL do Instagram para gerar o link oficial correto.
 */
export function normalizeInstagramHandle(raw = '') {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/\/.*$/, '')
    .trim();
  return cleaned || 'leticia15anos';
}

export function validateVideoFile(file, maxSizeMB = 50, maxDurationSec = 45) {
  return new Promise((resolve, reject) => {
    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
      reject(new Error(`O vídeo ultrapassa o limite de ${maxSizeMB}MB.`));
      return;
    }

    const video = document.createElement('video');
    video.preload = 'metadata';
    const url = URL.createObjectURL(file);

    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      if (video.duration && video.duration > maxDurationSec) {
        reject(new Error(`O vídeo deve ter no máximo ${maxDurationSec} segundos.`));
      } else {
        resolve({ duration: Math.round(video.duration || 0) });
      }
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ duration: 0 });
    };

    video.src = url;
  });
}

export function getFileFingerprint(file) {
  return `${file.name}_${file.size}_${file.lastModified}`;
}

export function formatBytes(bytes = 0) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
