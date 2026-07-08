import { Eye, FileEdit, Save, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import {
  Button,
  Drawer,
  DrawerContent,
  FilterSelectInline,
  FormField,
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import type { ContentStatus } from '@/types';

import { AiActionsBar } from './AiActionsBar';
import { contentConfigs, type EditorField } from './content-config';
import { emptyDraft, type ContentDraft } from './content-draft';
import { ContentPreview } from './ContentPreview';
import { ImageUpload } from './ImageUpload';
import { RichTextEditor } from './RichTextEditor';
import { TagInput } from './TagInput';

/**
 * ContentEditorDrawer — the single Create/Edit surface for all four content
 * types (Blueprint §13.3 unified CMS). A full-screen drawer (per the UI
 * requirement: no placeholder toasts — primary actions open a real surface)
 * driven entirely by `contentConfigs`, so KB, Videos, Newsletters, and Alerts
 * share one form, one preview, one save/publish flow. Edit ⇄ Preview tabs, an
 * unsaved-changes guard, Save Draft, and Publish live in the footer.
 */

export interface EditorResult {
  draft: ContentDraft;
  /** Which button was pressed — decides the resulting lifecycle status. */
  intent: 'draft' | 'publish' | 'save';
}

interface ContentEditorDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The working draft (create = fresh, edit/duplicate = seeded). */
  draft: ContentDraft | undefined;
  onSubmit: (result: EditorResult) => void;
}

type EditorTab = 'edit' | 'preview';

const STATUS_OPTIONS: ContentStatus[] = ['draft', 'published', 'archived'];

export function ContentEditorDrawer({ open, onOpenChange, draft: seed, onSubmit }: ContentEditorDrawerProps) {
  const type = seed?.type ?? 'article';
  const config = contentConfigs[type];
  const isEdit = Boolean(seed?.id);

  const [draft, setDraft] = useState<ContentDraft>(() => seed ?? emptyDraft(type));
  const [tab, setTab] = useState<EditorTab>('edit');
  const [dirty, setDirty] = useState(false);
  const [confirmingClose, setConfirmingClose] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Re-seed each time the drawer opens with a (possibly new) target.
  useEffect(() => {
    if (open && seed) {
      setDraft(seed);
      setTab('edit');
      setDirty(false);
      setConfirmingClose(false);
      setErrors({});
    }
  }, [open, seed]);

  const patch = (partial: Partial<ContentDraft>) => {
    setDraft((prev) => ({ ...prev, ...partial }));
    setDirty(true);
  };

  const patchExtra = (name: string, value: string | string[]) => {
    setDraft((prev) => ({ ...prev, extra: { ...prev.extra, [name]: value } }));
    setDirty(true);
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!draft.title.trim()) next.title = `Enter a ${config.singular} title`;
    if (!draft.category) next.category = 'Choose a category';
    if (!draft.summary.trim()) next.summary = 'Add a short summary';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = (intent: EditorResult['intent']) => {
    if (!validate()) {
      setTab('edit');
      return;
    }
    onSubmit({ draft, intent });
    onOpenChange(false);
  };

  const requestClose = () => {
    if (dirty) setConfirmingClose(true);
    else onOpenChange(false);
  };

  const halfFields = useMemo(() => config.fields.filter((f) => f.span !== 'full'), [config.fields]);
  const fullFields = useMemo(() => config.fields.filter((f) => f.span === 'full'), [config.fields]);

  const bodyLabel =
    type === 'video' ? 'Description' : type === 'alert' ? 'Alert message' : 'Content';

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!next) requestClose();
        else onOpenChange(true);
      }}
    >
      <DrawerContent
        className="max-w-full sm:max-w-3xl lg:max-w-4xl"
        hideClose
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => {
          e.preventDefault();
          requestClose();
        }}
      >
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-border p-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-medium text-foreground-muted">
                <config.icon className="size-4 text-brand-500" aria-hidden />
                {config.title}
              </div>
              <h2 className="mt-1 truncate text-xl font-semibold tracking-tight text-foreground">
                {isEdit ? `Edit ${config.singular}` : config.createLabel}
              </h2>
            </div>
            <Tabs value={tab} onValueChange={(v) => setTab(v as EditorTab)}>
              <TabsList className="border-none">
                <TabsTrigger value="edit" className="gap-1.5">
                  <FileEdit className="size-4" /> Edit
                </TabsTrigger>
                <TabsTrigger value="preview" className="gap-1.5">
                  <Eye className="size-4" /> Preview
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            {tab === 'preview' ? (
              <div className="p-6">
                <ContentPreview draft={draft} />
              </div>
            ) : (
              <div className="mx-auto flex max-w-2xl flex-col gap-5 p-6">
                <AiActionsBar actions={config.aiActions} />

                <FormField
                  label="Title"
                  required
                  error={errors.title ?? ''}
                  renderControl={(props) => (
                    <Input
                      {...props}
                      value={draft.title}
                      onChange={(e) => patch({ title: e.target.value })}
                      placeholder={`${config.singular[0]!.toUpperCase()}${config.singular.slice(1)} title`}
                    />
                  )}
                />

                <FormField
                  label="Summary"
                  required
                  hint="A one- or two-line description shown in lists and search."
                  error={errors.summary ?? ''}
                  renderControl={(props) => (
                    <Textarea
                      {...props}
                      value={draft.summary}
                      onChange={(e) => patch({ summary: e.target.value })}
                      className="min-h-16"
                      placeholder="Short summary…"
                    />
                  )}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    label="Category"
                    required
                    error={errors.category ?? ''}
                    renderControl={(props) => (
                      <FilterSelectInline
                        {...props}
                        value={draft.category}
                        onChange={(v) => patch({ category: v })}
                        options={config.categories}
                        placeholder="Select a category"
                      />
                    )}
                  />
                  <FormField
                    label="Status"
                    renderControl={(props) => (
                      <FilterSelectInline
                        {...props}
                        value={draft.status}
                        onChange={(v) => patch({ status: v as ContentStatus })}
                        options={STATUS_OPTIONS}
                        className="capitalize"
                      />
                    )}
                  />
                </div>

                {/* Type-specific half fields */}
                {halfFields.length > 0 && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {halfFields.map((field) => (
                      <TypedField key={field.name} field={field} draft={draft} onChange={patchExtra} />
                    ))}
                  </div>
                )}

                {/* Tags (applicable to all except where noted) */}
                <FormField
                  label="Tags"
                  hint="Keywords that help search and the AI ground answers."
                  renderControl={(props) => (
                    <TagInput
                      {...props}
                      value={draft.tags}
                      onChange={(tags) => patch({ tags })}
                      placeholder="Add tags…"
                    />
                  )}
                />

                {/* Type-specific full-width fields (e.g. affected systems) */}
                {fullFields.map((field) => (
                  <TypedField key={field.name} field={field} draft={draft} onChange={patchExtra} full />
                ))}

                {config.image && (
                  <ImageUpload
                    label={config.image.label}
                    aspect={config.image.aspect}
                    value={draft.image}
                    onChange={(image) => patch({ image })}
                  />
                )}

                {/* Body */}
                {config.hasRichBody ? (
                  <FormField
                    label={bodyLabel}
                    renderControl={(props) => (
                      <RichTextEditor
                        {...props}
                        value={draft.body}
                        onChange={(body) => patch({ body })}
                        placeholder={`Write the ${config.singular}…`}
                      />
                    )}
                  />
                ) : (
                  <FormField
                    label={bodyLabel}
                    renderControl={(props) => (
                      <Textarea
                        {...props}
                        value={draft.body}
                        onChange={(e) => patch({ body: e.target.value })}
                        className="min-h-32"
                        placeholder={type === 'alert' ? 'Describe the impact and next update…' : 'Describe this video…'}
                      />
                    )}
                  />
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-border p-4">
            <span
              className={cn(
                'text-xs',
                dirty ? 'font-medium text-warning-foreground' : 'text-foreground-subtle',
              )}
            >
              {dirty ? 'Unsaved changes' : isEdit ? 'All changes saved' : 'Draft'}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={requestClose}>
                Cancel
              </Button>
              <Button variant="secondary" leftIcon={<Save />} onClick={() => submit(isEdit ? 'save' : 'draft')}>
                {isEdit ? 'Save changes' : 'Save draft'}
              </Button>
              <Button leftIcon={<Send />} onClick={() => submit('publish')}>
                {draft.status === 'published' ? 'Update' : 'Publish'}
              </Button>
            </div>
          </div>
        </div>

        {/* Unsaved-changes guard */}
        <UnsavedGuard
          open={confirmingClose}
          onOpenChange={setConfirmingClose}
          onDiscard={() => {
            setConfirmingClose(false);
            onOpenChange(false);
          }}
        />
      </DrawerContent>
    </Drawer>
  );
}

/** Render one type-specific field from config against the draft's `extra` bag. */
function TypedField({
  field,
  draft,
  onChange,
  full = false,
}: {
  field: EditorField;
  draft: ContentDraft;
  onChange: (name: string, value: string | string[]) => void;
  full?: boolean;
}) {
  const raw = draft.extra[field.name];

  if (field.kind === 'chips') {
    const value = Array.isArray(raw) ? raw : [];
    return (
      <FormField
        label={field.label}
        hint={field.hint}
        className={full ? 'w-full' : undefined}
        renderControl={(props) => (
          <TagInput {...props} value={value} onChange={(v) => onChange(field.name, v)} placeholder={field.placeholder} />
        )}
      />
    );
  }

  const value = typeof raw === 'string' ? raw : '';

  if (field.kind === 'select') {
    return (
      <FormField
        label={field.label}
        hint={field.hint}
        renderControl={(props) => (
          <FilterSelectInline
            {...props}
            value={value}
            onChange={(v) => onChange(field.name, v)}
            options={field.options ?? []}
          />
        )}
      />
    );
  }

  return (
    <FormField
      label={field.label}
      hint={field.hint}
      renderControl={(props) => (
        <div className="relative">
          <Input
            {...props}
            type={field.kind === 'number' ? 'number' : field.kind === 'date' ? 'date' : 'text'}
            value={value}
            onChange={(e) => onChange(field.name, e.target.value)}
            placeholder={field.placeholder}
            className={field.unit ? 'pr-12' : undefined}
          />
          {field.unit && (
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-foreground-subtle">
              {field.unit}
            </span>
          )}
        </div>
      )}
    />
  );
}

/** Small confirm dialog nested inside the editor for the unsaved-changes guard. */
function UnsavedGuard({
  open,
  onOpenChange,
  onDiscard,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDiscard: () => void;
}) {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-brand-950/40 p-6 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-xl">
        <h3 className="text-base font-semibold text-foreground">Discard changes?</h3>
        <p className="mt-1.5 text-sm text-foreground-muted">
          You have unsaved changes. Leaving now will discard them — this can’t be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Keep editing
          </Button>
          <Button variant="destructive" onClick={onDiscard}>
            Discard
          </Button>
        </div>
      </div>
    </div>
  );
}
