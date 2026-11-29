import type { ResolvedNameDisplay } from './types';

interface StyledPlayerNameProps {
  name: string;
  display: ResolvedNameDisplay;
  className?: string;
}

export function StyledPlayerName({
  name,
  display,
  className = '',
}: StyledPlayerNameProps) {
  return (
    <span className={`inline-flex items-center gap-1 min-w-0 max-w-full ${className}`}>
      <span className={`truncate ${display.textClassName}`}>{name}</span>
      {display.badgeIcon && (
        <span className="shrink-0 leading-none text-[0.95em]" aria-hidden="true">
          {display.badgeIcon}
        </span>
      )}
    </span>
  );
}
