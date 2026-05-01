import React, { useRef, useState } from 'react';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DropZoneProps {
  onFilesAdded: (files: File[]) => void;
}

export default function DropZone({ onFilesAdded }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
    if (files.length > 0) {
      onFilesAdded(files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files).filter(file => file.type.startsWith('image/')) : [];
    if (files.length > 0) {
      onFilesAdded(files);
    }
    // Reset input so the same file can be added again if needed
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative group cursor-pointer border-2 border-dashed rounded-3xl p-12 transition-all duration-300 flex flex-col items-center justify-center text-center
        ${isDragging 
          ? 'border-emerald-500 bg-emerald-50/50 scale-[1.02]' 
          : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 shadow-sm'
        }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        multiple
        accept="image/*"
        className="hidden"
      />
      
      <div className={`p-6 rounded-full mb-6 transition-colors duration-300 ${isDragging ? 'bg-emerald-100 text-emerald-600' : 'bg-neutral-100 text-neutral-400 group-hover:text-neutral-500'}`}>
        <Upload size={32} />
      </div>

      <h3 className="text-xl font-medium text-neutral-900 mb-2">
        {isDragging ? 'Release to drop' : 'Drop your images here'}
      </h3>
      <p className="text-neutral-500 max-w-sm">
        Supports PNG, JPG, WEBP, and AVIF. <br />
        Automatically targets under 1MB per image.
      </p>

      <div className="mt-8 flex items-center gap-3 text-xs font-medium text-neutral-400">
        <span className="px-2.5 py-1 bg-white border border-neutral-100 rounded-lg shadow-sm">Fast batch processing</span>
        <span className="px-2.5 py-1 bg-white border border-neutral-100 rounded-lg shadow-sm">Zero data leaves browser</span>
      </div>
    </motion.div>
  );
}
