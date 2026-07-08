import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button, Input } from '@/components/ui';
import type { CategorySetting } from '@/types';

/**
 * CategoryManager — add/remove content categories (Blueprint §13.3 settings:
 * Knowledge/Video/Newsletter/Alert categories). Local, optimistic state; the
 * count chip shows how many items sit in each category.
 */
export function CategoryManager({
  title,
  description,
  initial,
}: {
  title: string;
  description: string;
  initial: readonly CategorySetting[];
}) {
  const [categories, setCategories] = useState<readonly CategorySetting[]>(initial);
  const [value, setValue] = useState('');

  const add = () => {
    const label = value.trim();
    if (!label) return;
    if (categories.some((c) => c.label.toLowerCase() === label.toLowerCase())) {
      toast.error('That category already exists.');
      return;
    }
    setCategories((prev) => [...prev, { id: `cat_${Date.now()}`, label, count: 0 }]);
    setValue('');
    toast.success(`Added “${label}”.`);
  };

  const remove = (id: string) => setCategories((prev) => prev.filter((c) => c.id !== id));

  return (
    <div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mb-3 text-xs text-foreground-muted">{description}</p>

      <div className="mb-4 flex flex-wrap gap-2">
        {categories.map((c) => (
          <span
            key={c.id}
            className="group inline-flex items-center gap-2 rounded-full border border-border bg-surface-muted py-1 pl-3 pr-1.5 text-sm text-foreground"
          >
            {c.label}
            <span className="rounded-full bg-surface px-1.5 text-2xs tabular-nums text-foreground-subtle">{c.count}</span>
            <button
              type="button"
              onClick={() => remove(c.id)}
              className="flex size-5 items-center justify-center rounded-full text-foreground-subtle transition-colors hover:bg-danger-subtle hover:text-danger"
              aria-label={`Remove ${c.label}`}
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
          placeholder="Add a category…"
          className="max-w-xs"
          aria-label={`New ${title} category`}
        />
        <Button variant="secondary" leftIcon={<Plus />} onClick={add}>
          Add
        </Button>
      </div>
    </div>
  );
}
