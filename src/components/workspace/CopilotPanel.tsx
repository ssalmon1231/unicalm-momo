'use client';
import { useState } from 'react';
import type { InterventionPackage, RiskAgentResponse, UUID } from '@/types';
import { useDemo } from '@/components/providers/DemoProvider';
import { ACCOUNT_STATE_VI, ALERT_TYPE_VI, CATEGORY_VI, pct, vnd } from './labels';

// Chủ file: Tuấn — D2-08. Copilot Hạ cánh mềm: Risk Agent soạn gói → chuyên viên Approve & Deploy.

function PackageList({ pkg }: { pkg: InterventionPackage }) {
  const items: string[] = [];
  if (pkg.installmentSplit) {
    const s = pkg.installmentSplit;
    items.push(`Chia ${vnd(s.principal)} thành ${s.months} kỳ, mỗi kỳ ${vnd(s.monthlyAmount)}${s.feeWaived ? ', miễn phí' : ''}`);
  }
  if (pkg.airlock) items.push(`Siết ngân sách sale về ${vnd(pkg.airlock.newSaleBudgetCap)} (α = ${pkg.airlock.alpha.toLocaleString('vi-VN')})`);
  if (pkg.categorySoftLock) {
    items.push(`Khóa mềm ${pkg.categorySoftLock.categories.map((c) => CATEGORY_VI[c]).join(', ')} trong ${pkg.categorySoftLock.durationDays} ngày`);
  }
  if (pkg.limitStep) items.push(`Hạ hạn mức ${vnd(pkg.limitStep.fromLimit)} → ${vnd(pkg.limitStep.toLimit)} (−${pct(pkg.limitStep.stepPct)})`);
  if (pkg.cooldownHours > 0) items.push(`Thời gian hạ nhiệt ${pkg.cooldownHours} giờ`);
  return (
    <ul className="space-y-1.5 text-sm">
      {items.map((t) => (
        <li key={t} className="flex gap-2"><span aria-hidden className="text-pink-600">•</span><span>{t}</span></li>
      ))}
    </ul>
  );
}

export function CopilotPanel({ alertId }: { alertId: UUID }) {
  const { state, draftIntervention, approveIntervention } = useDemo();
  const [agent, setAgent] = useState<{ alertId: UUID; data: RiskAgentResponse } | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const alert = state.alerts.find((a) => a.id === alertId);
  const profile = alert ? state.profiles.find((p) => p.id === alert.studentId) : undefined;
  const agentData = agent?.alertId === alertId ? agent.data : null;
  // Ưu tiên bản mới nhất trong state (Realtime cập nhật trạng thái DEPLOYED), sau đó tới bản vừa soạn.
  const intervention =
    state.interventions.filter((i) => i.alertId === alertId && i.status !== 'CANCELLED').at(-1)
    ?? (agentData ? state.interventions.find((i) => i.id === agentData.intervention.id) ?? agentData.intervention : null);
  const deployed = intervention?.status === 'DEPLOYED';

  if (!alert) {
    return <section className="rounded-xl bg-white p-4 text-sm text-slate-500 shadow-sm">Chọn một tài khoản trong danh sách để xem gói đề xuất.</section>;
  }

  const onDraft = async () => {
    setDrafting(true); setError(null);
    const res = await draftIntervention(alertId);
    setDrafting(false);
    if (res.ok) setAgent({ alertId, data: res.data });
    else setError(res.error.messageVi);
  };

  const onApprove = async () => {
    if (!intervention || deployed || approving) return;
    setApproving(true); setError(null);
    const res = await approveIntervention(intervention);
    setApproving(false);
    if (!res.ok) setError(res.error.messageVi);
  };

  return (
    <section className="space-y-4 rounded-xl bg-white p-4 shadow-sm" aria-live="polite">
      <header>
        <p className="text-xs font-medium uppercase tracking-wide text-pink-700">Copilot Hạ cánh mềm</p>
        <h2 className="text-lg font-bold">{profile?.fullName ?? 'Tài khoản'}</h2>
        <p className="text-xs text-slate-500">
          {profile?.schoolLabel} · {ALERT_TYPE_VI[alert.alertType]} · trạng thái {profile ? ACCOUNT_STATE_VI[profile.accountState] : '—'}
        </p>
      </header>

      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-slate-50 p-2"><dt className="text-xs text-slate-500">Tái chi trong 72h</dt><dd className="font-semibold tabular-nums">{pct(alert.metrics.respend72hRatio)}</dd></div>
        <div className="rounded-lg bg-slate-50 p-2"><dt className="text-xs text-slate-500">Gối đầu liên tiếp</dt><dd className="font-semibold tabular-nums">{alert.metrics.consecutiveRolloverMonths} tháng</dd></div>
        <div className="rounded-lg bg-slate-50 p-2"><dt className="text-xs text-slate-500">Nợ / thu nhập (DTI)</dt><dd className="font-semibold tabular-nums">{pct(alert.metrics.dti)}</dd></div>
        <div className="rounded-lg bg-slate-50 p-2"><dt className="text-xs text-slate-500">Thiếu hụt dự kiến T+1</dt><dd className="font-semibold tabular-nums">{vnd(alert.metrics.projectedDeficitT1)}</dd></div>
      </dl>

      {!intervention && (
        <button type="button" onClick={() => void onDraft()} disabled={drafting}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 font-semibold text-white hover:bg-slate-700 disabled:cursor-wait disabled:opacity-60">
          {drafting ? 'Risk Agent đang soạn gói…' : 'Nhờ Risk Agent soạn gói Hạ cánh mềm'}
        </button>
      )}

      {intervention && (
        <div className="space-y-3">
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="mb-1 text-xs font-medium text-slate-500">
              Bản nháp của Risk Agent {intervention.aiSource === 'fallback' ? '(dự phòng tất định)' : ''}
            </p>
            <p className="text-sm leading-relaxed">{intervention.aiNarrative}</p>
            {agentData && agentData.ai.rationaleVi.length > 0 && (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-slate-600">
                {agentData.ai.rationaleVi.map((r) => <li key={r}>{r}</li>)}
              </ul>
            )}
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="mb-2 text-xs font-medium text-slate-500">Gói đề xuất (số liệu do engine tính)</p>
            <PackageList pkg={intervention.package} />
          </div>
          <div className="rounded-lg bg-pink-50 p-3">
            <p className="mb-1 text-xs font-medium text-pink-800">Tin nhắn gửi sinh viên</p>
            <p className="text-sm">{intervention.studentMessage}</p>
          </div>

          <button type="button" onClick={() => void onApprove()} disabled={deployed || approving}
            aria-disabled={deployed || approving}
            className={`w-full rounded-lg px-4 py-2.5 font-semibold text-white transition ${deployed ? 'cursor-default bg-emerald-600' : 'bg-pink-600 hover:bg-pink-700 disabled:cursor-wait disabled:opacity-60'}`}>
            {deployed ? '✓ Đã triển khai tới sinh viên' : approving ? 'Đang triển khai…' : 'Approve & Deploy'}
          </button>
          {deployed && intervention.deployedAt && (
            <p className="text-center text-xs text-slate-500">
              {intervention.approvedBy ?? 'Chuyên viên'} duyệt lúc {new Date(intervention.deployedAt).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
            </p>
          )}
        </div>
      )}

      {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
    </section>
  );
}
