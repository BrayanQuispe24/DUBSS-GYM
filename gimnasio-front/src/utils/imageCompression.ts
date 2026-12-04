/**
 * Comprime y redimensiona una fotografía en el navegador usando Canvas API
 * antes de enviarla al backend (MediaPipe Pose).
 *
 * Mantiene la relación de aspecto dentro de `maxDimension` px y exporta en JPEG,
 * reduciendo archivos pesados (3–10 MB) a ~150–350 KB para compatibilidad tanto
 * en entornos locales (PHP 2M) como en producción.
 */
export const compressImageForPose = async (
  file: File,
  maxDimension = 1280,
  quality = 0.85
): Promise<File> => {
  // Si ya es un JPEG liviano (< 600 KB), evitar reprocesar innecesariamente
  if (file.type === 'image/jpeg' && file.size <= 600 * 1024) {
    return file;
  }

  return new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        URL.revokeObjectURL(objectUrl);

        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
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
          resolve(file);
          return;
        }

        // Fondo blanco por si el archivo original es PNG con transparencia
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }

            // Si por alguna razón el JPEG resultante fuera más grande que el original
            // y el original ya cabe holgadamente (< 1.5 MB), conservar el original.
            if (blob.size >= file.size && file.size < 1.5 * 1024 * 1024) {
              resolve(file);
              return;
            }

            const baseName = file.name.replace(/\.[^/.]+$/, '') || 'captura';
            const compressedFile = new File([blob], `${baseName}.jpg`, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          },
          'image/jpeg',
          quality
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
};

