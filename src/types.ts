export interface CompressedImage {
  id: string;
  originalFile: File;
  compressedFile?: File;
  status: 'pending' | 'compressing' | 'completed' | 'error';
  progress: number;
  originalSize: number;
  compressedSize?: number;
  error?: string;
}

export interface CompressionSettings {
  maxSizeMB: number;
  maxWidthOrHeight: number;
  useWebWorker: boolean;
  initialQuality: number;
}
