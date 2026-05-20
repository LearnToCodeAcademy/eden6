import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  folder: string;
  imageUrl?: string | null;
}

function folderLabel(folder: string): string {
  const parts = folder.split('/');
  const sub = parts[parts.length - 1] ?? folder;
  return sub.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export default function SceneImageBubble({ folder, imageUrl }: Props) {
  if (!imageUrl) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className="mx-2 my-2 rounded-xl overflow-hidden relative"
      style={{ height: '180px' }}
    >
      <img
        src={imageUrl}
        alt={folderLabel(folder)}
        className="w-full h-full object-cover"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 px-3 py-2 flex items-center gap-1.5">
        <span className="w-1 h-1 rounded-full bg-amber-400/80 shrink-0" />
        <span className="text-white/70 text-xs tracking-wide">{folderLabel(folder)}</span>
      </div>
    </motion.div>
  );
}
