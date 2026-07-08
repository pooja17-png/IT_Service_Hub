import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui';
import { cn } from '@/lib/utils';
import { getInitials } from '@/lib/format';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | undefined;
  className?: string;
}

/** Avatar with photo + initials fallback, sized for admin tables and profiles. */
export function UserAvatar({ name, avatarUrl, className }: UserAvatarProps) {
  return (
    <Avatar className={cn('size-9', className)}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
      <AvatarFallback>{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}
