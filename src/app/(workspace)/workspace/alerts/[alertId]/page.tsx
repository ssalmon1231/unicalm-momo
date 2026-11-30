// Chủ file: Người 3 — D2-08 AlertDetail + CopilotPanel. Placeholder.
export default async function AlertDetailPage({ params }: { params: Promise<{ alertId: string }> }) {
  const { alertId } = await params;
  return (
    <section>
      <h1 className="text-xl font-bold">Chi tiết cảnh báo</h1>
      <p className="text-sm text-slate-500">Alert: {alertId}</p>
      <p className="text-xs text-slate-400">TODO Người 3: AlertDetail, CopilotPanel, nút “Approve &amp; Deploy” (D2-08)</p>
    </section>
  );
}
