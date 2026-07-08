import { useAuth } from '@/auth';
import { getInitials } from '@/lib/format';
import type { UserMessage } from '../assistant-types';

/**
 * UserMessageBubble — the person's turn in the conversation. Right-aligned with
 * a brand-tinted bubble and the user's initials, so the thread reads as a clear
 * back-and-forth (Blueprint §15.1). Distinct from the assistant card, which is
 * left-aligned and richer, reinforcing "who said what" without relying on color.
 */
export function UserMessageBubble({ message }: { message: UserMessage }) {
  const { user } = useAuth();
  return (
    <div className="flex justify-end gap-3 sm:gap-4">
      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-gradient px-4 py-3 text-white shadow-sm sm:max-w-[75%]">
        <p className="whitespace-pre-wrap text-sm leading-relaxed sm:text-base">{message.text}</p>
      </div>
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-xs font-semibold text-foreground-muted ring-1 ring-border">
        {getInitials(user?.fullName ?? 'You')}
      </span>
    </div>
  );
}
