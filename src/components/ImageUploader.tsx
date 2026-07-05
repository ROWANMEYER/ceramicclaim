'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, X, FileImage, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ImageData {
  imageData: string;
  fileName: string;
  createdAt: string;
}

interface ImageUploaderProps {
  images: ImageData[];
  onChange: (images: ImageData[]) => void;
}

export default function ImageUploader({ images, onChange }: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newImagesPromises = fileArray
      .filter(file => file.type.startsWith('image/'))
      .map(file => {
        return new Promise<ImageData>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            resolve({
              imageData: e.target?.result as string,
              fileName: file.name,
              createdAt: new Date().toISOString(),
            });
          };
          reader.readAsDataURL(file);
        });
      });

    const newImages = await Promise.all(newImagesPromises);
    onChange([...images, ...newImages]);
  }, [images, onChange]);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const onBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

  const removeImage = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  return (
    <div className="w-full space-y-6">
      <div
        className={cn(
          "relative border-2 border-dashed rounded-3xl p-12 text-center cursor-pointer transition-all duration-300 group",
          isDragging 
            ? "border-primary bg-primary/5 scale-[0.99] shadow-inner" 
            : "border-border hover:border-primary/50 hover:bg-secondary/30"
        )}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={onBrowseClick}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileInputChange}
          multiple
          accept="image/*"
          className="hidden"
        />
        
        <div className="flex flex-col items-center">
          <div className={cn(
            "p-4 rounded-2xl bg-secondary mb-4 transition-transform duration-300",
            isDragging ? "scale-110" : "group-hover:scale-110"
          )}>
            <Upload className="text-primary" size={32} />
          </div>
          <p className="text-xl font-bold tracking-tight mb-2">Drop your evidence here</p>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto">
            Upload multiple photos of the damaged items or shortages for the audit trail.
          </p>
          <div className="mt-6 px-6 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-bold shadow-lg shadow-primary/20">
            Browse Files
          </div>
        </div>
      </div>

      <AnimatePresence>
        {images.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {images.map((image, index) => (
              <motion.div 
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                key={image.fileName + index} 
                className="relative group aspect-square rounded-2xl overflow-hidden border border-border shadow-sm"
              >
                <img
                  src={image.imageData}
                  alt={image.fileName}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeImage(index);
                    }}
                    className="p-2 bg-red-500 text-white rounded-xl shadow-xl hover:bg-red-600 transition-all active:scale-90"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
                  <p className="text-[10px] font-bold text-white truncate flex items-center gap-1">
                    <FileImage size={10} />
                    {image.fileName}
                  </p>
                </div>
              </motion.div>
            ))}
            
            <button 
              type="button"
              onClick={onBrowseClick}
              className="aspect-square rounded-2xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-secondary/30 transition-all flex flex-col items-center justify-center text-muted-foreground hover:text-primary gap-2"
            >
              <Plus size={24} />
              <span className="text-xs font-bold uppercase tracking-wider">Add More</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
