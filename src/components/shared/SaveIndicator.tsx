import { CircleAlert, CloudCheck } from 'lucide-react';
import { useAppStore } from '../../context/AppStore';

/** "Your progress is automatically saved." with live status. */
export function SaveIndicator({ className = '' }: { className?: string }) {
  const { saveStatus } = useAppStore();
  if (saveStatus.state === 'error') {
    return (
      <p className={`flex items-center gap-1.5 text-[12.5px] text-warning ${className}`} role="alert">
        <CircleAlert className="size-4 shrink-0" aria-hidden />
        <span>{saveStatus.message ?? 'Could not save your progress.'}</span>
      </p>
    );
  }
  return (
    <p className={`flex items-center gap-1.5 text-[12.5px] text-muted-foreground ${className}`}>
      <CloudCheck className="size-4 shrink-0 text-success" aria-hidden />
      <span>Your progress is automatically saved.</span>
    </p>
  );
}
