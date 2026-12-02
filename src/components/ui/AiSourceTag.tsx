import type { AiSource } from '@/types';
import { AI_SOURCE_LABEL_VI } from '@/lib/format';
import { Badge } from './Badge';

export function AiSourceTag({ source }: { source: AiSource }) {
  const tone = source === 'gemini' ? 'brand' : source === 'fallback' ? 'warning' : 'neutral';
  return (
    <Badge tone={tone}>
      <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M8 1.5l1.55 3.95L13.5 7l-3.95 1.55L8 12.5l-1.55-3.95L2.5 7l3.95-1.55L8 1.5z" />
      </svg>
      {AI_SOURCE_LABEL_VI[source]}
    </Badge>
  );
}
