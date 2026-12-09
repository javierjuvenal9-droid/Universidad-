import { useState } from 'react';
import {
  Backpack,
  BookOpen,
  IdCard,
  Laptop,
  Package,
  Watch,
} from 'lucide-react';
import { CATEGORY_LABELS, ImageKey, ItemCategory, ITEM_IMAGE_ASSETS } from '../types';

interface ItemMediaProps {
  imageKey: ImageKey;
  category: ItemCategory;
  title: string;
  folioCode: string;
  className?: string;
}

function CategoryIcon({ category, className }: { category: ItemCategory; className?: string }) {
  switch (category) {
    case 'electronica':
      return <Laptop className={className} />;
    case 'documentos':
      return <IdCard className={className} />;
    case 'mochilas':
      return <Backpack className={className} />;
    case 'libros':
      return <BookOpen className={className} />;
    case 'accesorios':
      return <Watch className={className} />;
    default:
      return <Package className={className} />;
  }
}

export function ItemMedia({
  imageKey,
  category,
  title,
  folioCode,
  className = 'aspect-[4/3]',
}: ItemMediaProps) {
  const [failed, setFailed] = useState(false);
  const asset = imageKey !== 'none' ? ITEM_IMAGE_ASSETS[imageKey] : null;

  if (asset && !failed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={asset.src}
          alt={`${title} — ${asset.alt}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-slate-100/90 border-b border-slate-200/80 flex flex-col justify-between p-5 ${className}`}
    >
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="font-mono tabular-nums tracking-tight">{folioCode}</span>
        <span>{CATEGORY_LABELS[category]}</span>
      </div>
      <div className="flex items-center justify-center my-auto">
        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600">
          <CategoryIcon category={category} className="w-6 h-6" />
        </div>
      </div>
      <div className="text-xs text-slate-500 truncate">
        Registro documental sin fotografía adjunta
      </div>
    </div>
  );
}
