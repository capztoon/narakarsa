import { Avatar } from "../1_atoms";

interface GreetingProps {
  title: string;
  subtitle: string;
  avatarUrl?: string | null;
  showAvatar?: boolean;
}

export function Greeting({
  title,
  subtitle,
  avatarUrl,
  showAvatar = true,
}: GreetingProps) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {showAvatar && <Avatar src={avatarUrl} name={subtitle} size="md" />}
      <div className="min-w-0 leading-tight">
        <p className="truncate text-base font-semibold text-on-surface">{title}</p>
        <p className="truncate text-xs text-on-surface-muted">{subtitle}</p>
      </div>
    </div>
  );
}