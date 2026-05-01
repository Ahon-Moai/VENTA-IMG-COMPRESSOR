import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, RefreshCw, CheckCircle, AlertCircle, Trash2, FileOutput, Layers, Github } from 'lucide-react';
import confetti from 'canvas-confetti';
import JSZip from 'jszip';
import DropZone from './DropZone';
import { CompressedImage } from '../types';
import { compressImage, formatBytes, getCompressionRatio } from '../lib/compression';

export default function ImageCompressor() {
  const [images, setImages] = useState<CompressedImage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const addFiles = (files: File[]) => {
    const newImages: CompressedImage[] = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      originalFile: file,
      status: 'pending',
      progress: 0,
      originalSize: file.size,
    }));
    setImages(prev => [...prev, ...newImages]);
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };

  const clearAll = () => {
    setImages([]);
  };

  const processAll = useCallback(async () => {
    if (isProcessing) return;
    setIsProcessing(true);

    const pending = images.filter(img => img.status === 'pending' || img.status === 'error');
    
    // Process in small batches of 3 to avoid freezing the tab too much
    const batchSize = 3;
    for (let i = 0; i < pending.length; i += batchSize) {
      const batch = pending.slice(i, i + batchSize);
      
      await Promise.all(batch.map(async (img) => {
        setImages(prev => prev.map(p => p.id === img.id ? { ...p, status: 'compressing' } : p));
        
        try {
          const compressed = await compressImage(img.originalFile, {}, (progress) => {
            setImages(prev => prev.map(p => p.id === img.id ? { ...p, progress: Math.round(progress * 100) } : p));
          });

          setImages(prev => prev.map(p => p.id === img.id ? { 
            ...p, 
            status: 'completed', 
            compressedFile: compressed, 
            compressedSize: compressed.size,
            progress: 100
          } : p));
        } catch (error) {
          setImages(prev => prev.map(p => p.id === img.id ? { 
            ...p, 
            status: 'error', 
            error: 'Compression failed' 
          } : p));
        }
      }));
    }

    setIsProcessing(false);
    
    const completedCount = images.filter(img => img.status === 'completed').length + 1;
    if (completedCount > 0) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#34d399', '#6ee7b7']
      });
    }
  }, [images, isProcessing]);

  const downloadImage = (img: CompressedImage) => {
    if (!img.compressedFile) return;
    const url = URL.createObjectURL(img.compressedFile);
    const a = document.createElement('a');
    a.href = url;
    a.download = `compressed_${img.originalFile.name}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAll = async () => {
    const completed = images.filter(img => img.status === 'completed' && img.compressedFile);
    if (completed.length === 0) return;

    if (completed.length === 1) {
      downloadImage(completed[0]);
      return;
    }

    const zip = new JSZip();
    completed.forEach(img => {
      if (img.compressedFile) {
        zip.file(`compressed_${img.originalFile.name}`, img.compressedFile);
      }
    });

    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'opticpress_images.zip';
    a.click();
    URL.revokeObjectURL(url);
  };

  const stats = images.reduce((acc, img) => {
    if (img.status === 'completed' && img.compressedSize) {
      acc.saved += (img.originalSize - img.compressedSize);
      acc.count++;
    }
    return acc;
  }, { saved: 0, count: 0 });

  return (
    <div className="max-w-5xl mx-auto px-6 py-12 lg:py-20">
      <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold uppercase tracking-wider">
            <Layers size={14} />
            Optimized for Web
          </div>
          <h1 className="text-5xl font-black text-neutral-900 tracking-tight">
            OpticPress<span className="text-emerald-500">.</span>
          </h1>
          <p className="text-lg text-neutral-500 max-w-xl leading-relaxed">
            Fast, secure, and smart image compression. Keep your quality high and your file sizes under 1MB. All processing happens right in your browser.
          </p>
        </div>

        {images.length > 0 && (
          <div className="flex items-center gap-3">
             <button
              onClick={clearAll}
              className="px-5 py-2.5 rounded-xl text-neutral-500 hover:bg-neutral-100 font-medium transition-colors border border-neutral-200"
            >
              Clear All
            </button>
            <button
              onClick={images.some(i => i.status === 'pending') ? processAll : downloadAll}
              disabled={isProcessing}
              className={`px-8 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:scale-100 ${
                images.some(i => i.status === 'pending')
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-200'
                  : 'bg-neutral-900 hover:bg-neutral-800 text-white shadow-neutral-200'
              }`}
            >
              {isProcessing ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  Processing...
                </>
              ) : images.some(i => i.status === 'pending') ? (
                <>
                  <RefreshCw size={18} />
                  Compress {images.filter(i => i.status === 'pending').length} Images
                </>
              ) : (
                <>
                  <Download size={18} />
                  Download ZIP
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {images.length === 0 ? (
        <DropZone onFilesAdded={addFiles} />
      ) : (
        <div className="space-y-4">
          {stats.count > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3 text-emerald-700">
                <CheckCircle size={20} className="text-emerald-500" />
                <span className="font-semibold">Successfully saved {formatBytes(stats.saved)} across {stats.count} images!</span>
              </div>
              <div className="text-xs font-mono uppercase tracking-widest text-emerald-600/50 font-bold">
                Batch Efficiency: {Math.round((stats.saved / images.reduce((a, b) => a + b.originalSize, 0)) * 100)}%
              </div>
            </motion.div>
          )}

          <div className="grid grid-cols-1 gap-3">
            <AnimatePresence mode="popLayout text-xs font-medium text-neutral-400 px-4 mb-2">
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-6">FILE NAME</div>
                <div className="col-span-2 text-right">ORIGINAL</div>
                <div className="col-span-2 text-right">OPTIMIZED</div>
                <div className="col-span-2 text-right">ACTION</div>
              </div>
            </AnimatePresence>
            
            <AnimatePresence mode="popLayout">
              {images.map((img) => (
                <motion.div
                  key={img.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="group bg-white border border-neutral-200 rounded-2xl p-4 hover:border-neutral-300 hover:shadow-md transition-all grid grid-cols-12 gap-4 items-center"
                >
                  <div className="col-span-6 flex items-center gap-4 overflow-hidden">
                    <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-400 group-hover:bg-neutral-200 group-hover:text-neutral-500 transition-colors flex-shrink-0 overflow-hidden">
                      {img.status === 'completed' && img.compressedFile ? (
                        <img 
                          src={URL.createObjectURL(img.originalFile)} 
                          alt="preview" 
                          className="w-full h-full object-cover" 
                        />
                      ) : (
                        <Layers size={20} />
                      )}
                    </div>
                    <div className="truncate">
                      <div className="font-bold text-neutral-900 truncate">
                        {img.originalFile.name}
                      </div>
                      <div className="text-xs text-neutral-400 uppercase tracking-tighter">
                        {img.originalFile.type.split('/')[1]}
                      </div>
                    </div>
                  </div>

                  <div className="col-span-2 text-right font-mono text-sm text-neutral-500">
                    {formatBytes(img.originalSize)}
                  </div>

                  <div className="col-span-2 text-right overflow-hidden">
                    {img.status === 'completed' ? (
                      <div className="space-y-1">
                        <div className="font-mono text-sm font-bold text-emerald-600">
                          {formatBytes(img.compressedSize || 0)}
                        </div>
                        <div className="text-[10px] font-black text-emerald-500 bg-emerald-50 inline-block px-1.5 py-0.5 rounded uppercase">
                          -{getCompressionRatio(img.originalSize, img.compressedSize || 0)}%
                        </div>
                      </div>
                    ) : img.status === 'compressing' ? (
                      <div className="w-full bg-neutral-100 h-1.5 rounded-full overflow-hidden">
                        <motion.div 
                          className="h-full bg-emerald-500"
                          initial={{ width: 0 }}
                          animate={{ width: `${img.progress}%` }}
                        />
                      </div>
                    ) : img.status === 'error' ? (
                      <div className="text-red-500 flex items-center justify-end gap-1 text-xs">
                        <AlertCircle size={14} />
                        Error
                      </div>
                    ) : (
                      <span className="text-neutral-300 text-xs uppercase tracking-widest font-bold">Waiting</span>
                    )}
                  </div>

                  <div className="col-span-2 flex items-center justify-end gap-2">
                    {img.status === 'completed' ? (
                      <button
                        onClick={() => downloadImage(img)}
                        className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                        title="Download"
                      >
                        <Download size={18} />
                      </button>
                    ) : (
                      <div className="p-2 text-neutral-200">
                        <Download size={18} />
                      </div>
                    )}
                    <button
                      onClick={() => removeImage(img.id)}
                      className="p-2 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="Remove"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            <motion.button
              layout
              onClick={() => document.querySelector('input')?.click()}
              className="w-full py-4 border-2 border-dashed border-neutral-100 rounded-2xl flex items-center justify-center gap-2 text-neutral-400 hover:border-neutral-200 hover:text-neutral-500 transition-all font-medium"
            >
              <Layers size={18} />
              Add more images...
            </motion.button>
          </div>
        </div>
      )}

      <footer className="mt-20 pt-12 border-t border-neutral-100 text-center space-y-6">
        <div className="flex items-center justify-center gap-8 text-xs font-black uppercase tracking-[0.2em] text-neutral-300">
          <div className="flex items-center gap-2">
            <CheckCircle size={14} /> 100% PRIVATE
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle size={14} /> BATCH READY
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle size={14} /> SMART RESIZE
          </div>
        </div>
        <p className="text-neutral-400 text-sm">
          A purely client-side tool. Your images never touch any server.
        </p>
      </footer>
    </div>
  );
}
