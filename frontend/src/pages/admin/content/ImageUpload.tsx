import { ImagePlus, UploadCloud, X } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';

import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

/**
 * ImageUpload — the reusable hero-image picker shared by the Knowledge Base
 * (featured image), Newsletters (cover), and Training Videos (thumbnail). UI
 * only: it reads a selected file into a local object URL for preview and reports
 * the file name upward; nothing is uploaded to a server this sprint.
 */
interface ImageUploadProps {
  label: string;
  aspect: 'wide' | 'video';
  /** Currently-selected file name (persisted in the form state). */
  value: string;
  onChange: (fileName: string) => void;
}

export function ImageUpload({ label, aspect, value, onChange }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const accept = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    onChange(file.name);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    accept(e.dataTransfer.files?.[0]);
  };

  const clear = () => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    onChange('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const ratio = aspect === 'video' ? 'aspect-video' : 'aspect-[3/1]';

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {value ? (
        <div className={cn('group relative overflow-hidden rounded-lg border border-border bg-surface-muted', ratio)}>
          {previewUrl ? (
            <img src={previewUrl} alt={label} className="size-full object-cover" />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 text-foreground-muted">
              <ImagePlus className="size-6" aria-hidden />
              <span className="max-w-full truncate px-4 text-xs">{value}</span>
            </div>
          )}
          <button
            type="button"
            onClick={clear}
            aria-label={`Remove ${label.toLowerCase()}`}
            className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-md bg-brand-950/60 text-white opacity-0 transition-opacity hover:bg-brand-950/80 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors',
            ratio,
            dragging
              ? 'border-primary bg-brand-50 dark:bg-brand-950/30'
              : 'border-border bg-surface-muted/40 hover:border-brand-300 hover:bg-surface-muted',
          )}
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-surface text-foreground-muted">
            <UploadCloud className="size-5" aria-hidden />
          </span>
          <span className="text-sm font-medium text-foreground">Drag & drop or click to upload</span>
          <span className="text-2xs text-foreground-subtle">PNG, JPG or WebP · up to 5&nbsp;MB</span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => accept(e.target.files?.[0])}
      />
      {value && (
        <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => inputRef.current?.click()}>
          Replace image
        </Button>
      )}
    </div>
  );
}
