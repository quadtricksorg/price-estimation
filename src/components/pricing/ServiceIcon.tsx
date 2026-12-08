import { AppWindow, Clapperboard, Cloud, Globe, PenTool, Smartphone, type LucideIcon } from 'lucide-react';
import type { ServiceConfig } from '../../types/pricing';

const ICONS: Record<ServiceConfig['icon'], LucideIcon> = {
  globe: Globe,
  app: AppWindow,
  mobile: Smartphone,
  brand: PenTool,
  video: Clapperboard,
  cloud: Cloud,
};

export function ServiceIcon({ icon, className = 'size-5' }: { icon: ServiceConfig['icon']; className?: string }) {
  const Icon = ICONS[icon] ?? Globe;
  return <Icon className={className} aria-hidden strokeWidth={1.75} />;
}
