import { Copy, FileEdit, History, Send } from 'lucide-react';

import { Badge, Button, Drawer, DrawerContent, DrawerTitle, Separator } from '@/components/ui';
import { formatDate } from '@/lib/format';
import type { ContentManagementRow } from '@/types';

import { contentConfigs } from './content-config';
import { draftFromRow } from './content-draft';
import { ContentPreview } from './ContentPreview';

/**
 * ContentDetailDrawer — the Preview + Version History panel (Blueprint §13.3
 * S14 "versioning … preview mode"). A right-anchored drawer keeps the admin in
 * the list while inspecting an item. The preview reuses the shared
 * `ContentPreview` renderer so what admins see here matches the editor's
 * Preview tab exactly. Quick actions (Edit, Duplicate, Publish) bridge back
 * into the lifecycle without leaving the panel.
 */
export function ContentDetailDrawer({
  row,
  open,
  onOpenChange,
  onEdit,
  onDuplicate,
  onPublish,
}: {
  row: ContentManagementRow | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (row: ContentManagementRow) => void;
  onDuplicate: (row: ContentManagementRow) => void;
  onPublish: (row: ContentManagementRow) => void;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-w-xl">
        {row && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-border p-5 pr-12">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="capitalize">
                  {contentConfigs[row.type].singular}
                </Badge>
                <DrawerTitle className="text-base">Preview &amp; history</DrawerTitle>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {/* Faithful preview via the shared renderer */}
              <ContentPreview draft={draftFromRow(row)} />

              <Separator className="my-6" />

              {/* Version history */}
              <div>
                <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                  <History className="size-4 text-foreground-muted" aria-hidden /> Version history
                </h4>
                <ol className="flex flex-col">
                  {Array.from({ length: row.version }, (_, i) => {
                    const v = row.version - i;
                    const isCurrent = i === 0;
                    return (
                      <li key={v} className="relative flex gap-4 pb-5 last:pb-0">
                        {i < row.version - 1 && (
                          <span
                            className="absolute left-[0.9375rem] top-8 h-[calc(100%-1rem)] w-px bg-border"
                            aria-hidden
                          />
                        )}
                        <span className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-semibold text-foreground-muted ring-4 ring-surface">
                          v{v}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            Version {v}
                            {isCurrent && (
                              <Badge variant="success" className="ml-2 px-1.5 py-0 text-2xs">
                                Current
                              </Badge>
                            )}
                          </p>
                          <p className="text-xs text-foreground-muted">
                            {isCurrent ? 'Updated' : 'Edited'} {formatDate(row.updatedAt)} · {row.owner}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            {/* Quick actions */}
            <div className="flex items-center justify-end gap-2 border-t border-border p-4">
              <Button variant="ghost" leftIcon={<Copy />} onClick={() => onDuplicate(row)}>
                Duplicate
              </Button>
              {row.status !== 'published' && (
                <Button variant="secondary" leftIcon={<Send />} onClick={() => onPublish(row)}>
                  Publish
                </Button>
              )}
              <Button leftIcon={<FileEdit />} onClick={() => onEdit(row)}>
                Edit
              </Button>
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
