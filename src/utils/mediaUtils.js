/**
 * Comprime imagens no navegador antes do envio (zero consumo de créditos de transformação).
 * maxWidth=1600 e quality=0.80 mantêm nitidez em TVs/celulares reduzindo ~40% a 55% o peso.
 */
export async function compressImage(file, maxWidth = 1600, quality = 0.8) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;

      if (width <= maxWidth && height <= maxWidth && file.size < 450 * 1024) {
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
 * Gera capa JPG ultraleve para vídeos no Cloudinary — evita baixar megabytes de vídeo ao rolar a galeria.
 */
export function getVideoPosterUrl(url, width = 540) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/video/upload/')) {
    return '';
  }
  const cleanUrl = url.split('?')[0];
  const base = cleanUrl.replace(/\.(mp4|mov|webm|mkv|avi|m4v)$/i, '');
  if (base.includes('c_limit,w_')) return `${base}.jpg`;
  return `${base}.jpg`.replace(
    '/video/upload/',
    `/video/upload/so_0,c_limit,w_${width},q_auto:eco,f_auto/`
  );
}

/**
 * Entrega vídeo otimizado em 720p MP4 (converte .mov de iPhone e economiza bastante banda no Telão/Lightbox).
 */
export function getOptimizedVideoUrl(url, width = 720) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/video/upload/')) {
    return url;
  }
  const cleanUrl = url.split('?')[0];
  const mp4Url = cleanUrl.replace(/\.(mov|mkv|avi|m4v|webm)$/i, '.mp4');
  if (mp4Url.includes('c_limit,w_')) return mp4Url;
  return mp4Url.replace(
    '/video/upload/',
    `/video/upload/c_limit,w_${width},q_auto/`
  );
}

/**
 * Miniatura ultraleve para a grade (540px, economia de ~65% de banda em relação a 900px).
 * Para vídeos, devolve a capa JPG estática.
 */
export function getThumbnailUrl(url, mediaType = 'photo') {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  if (mediaType === 'video') {
    return getVideoPosterUrl(url, 540) || url;
  }
  if (!url.includes('/upload/') || url.includes('c_limit,w_')) return url;
  return url.replace('/upload/', '/upload/c_limit,w_540,q_auto:eco,f_auto/');
}

/**
 * Foto em alta definição (1600px) para Telão e Lightbox (converte HEIC de iPhone para WebP/JPG).
 */
export function getDisplayImageUrl(url) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  if (url.includes('c_limit,w_')) return url;
  return url.replace('/upload/', '/upload/c_limit,w_1600,q_auto:good,f_auto/');
}

export function normalizeInstagramHandle(raw = '') {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/\/.*$/, '')
    .trim();
  return cleaned || 'leticia15anos';
}

export function validateVideoFile(file, maxSizeMB = 25, maxDurationSec = 20) {
  return new Promise((resolve, reject) => {
    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
      reject(
        new Error(
          `O vídeo (${formatBytes(file.size)}) ultrapassa o limite de ${maxSizeMB}MB. Grave um clipe mais curto (até ${maxDurationSec}s).`
        )
      );
      return;
    }

    const video = document.createElement('video');
    video.preload = 'metadata';
    const url = URL.createObjectURL(file);

    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      if (video.duration && video.duration > maxDurationSec + 1) {
        reject(
          new Error(
            `O vídeo tem ${Math.round(video.duration)}s. O limite é de até ${maxDurationSec} segundos para manter o site rápido para todos.`
          )
        );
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
