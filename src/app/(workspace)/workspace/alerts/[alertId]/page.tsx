import Link from 'next/link';
import { CopilotPanel } from '@/components/workspace/CopilotPanel';

// Chủ file: Tuấn — D2-08. Chi tiết một cảnh báo + Copilot Hạ cánh mềm.
export default async function AlertDetailPage({ params }: { params: Promise<{ alertId: string }> }) {
  const { alertId } = await params;
  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <Link href="/workspace" className="text-sm text-pink-700 underline">← Về trang chính</Link>
      <CopilotPanel alertId={alertId} />
    </section>
  );
}
