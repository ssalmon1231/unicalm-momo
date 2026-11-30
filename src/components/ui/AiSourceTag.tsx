import type { AiSource } from '@/types';
import { AI_SOURCE_LABEL_VI } from '@/lib/format';
import { Badge } from './Badge';

export function AiSourceTag({ source }: { source: AiSource }) {
  const tone = source === 'gemini' ? 'brand' : source === 'fallback' ? 'warning' : 'neutral';
  return <Badge tone={tone}>✦ {AI_SOURCE_LABEL_VI[source]}</Badge>;
}
