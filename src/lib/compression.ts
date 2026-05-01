import imageCompression from 'browser-image-compression';
import { CompressionSettings } from './types';

export const COMPRESSION_DEFAULTS: CompressionSettings = {
  maxSizeMB: 1, // Target < 1MB
  maxWidthOrHeight: 2048,
  useWebWorker: true,
  initialQuality: 0.85,
};

export async function compressImage(
  file: File,
  settings: Partial<CompressionSettings> = {},
  onProgress?: (progress: number) => void
): Promise<File> {
  const options = {
    ...COMPRESSION_DEFAULTS,
    ...settings,
    onProgress: (p: number) => {
      if (onProgress) onProgress(p);
    },
  };

  try {
    const compressedFile = await imageCompression(file, options);
    return compressedFile;
  } catch (error) {
    console.error('Compression error:', error);
    throw error;
  }
}

export function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function getCompressionRatio(original: number, compressed: number) {
  if (original === 0) return 0;
  return Math.round(((original - compressed) / original) * 100);
}
