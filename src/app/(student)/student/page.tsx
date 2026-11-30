'use client';
import { useDemo } from '@/components/providers/DemoProvider';

// Chủ file: Người 1 — D1-08 StudentHome. Placeholder để kiểm tra luồng dữ liệu mock.
export default function StudentHomePage() {
  const { primaryStudent: s } = useDemo();
  if (!s) return null;
  return (
    <section className="space-y-3 p-4">
      <p className="text-sm text-slate-500">Xin chào</p>
      <h1 className="text-xl font-bold">{s.fullName}</h1>
      <p className="text-sm">Trạng thái: <b>{s.accountState}</b></p>
      <div className="rounded-xl bg-pink-50 p-4 text-sm">
        Đã tự khóa Ngân sách Sale 12.12: <b>{s.saleBudgetCap.toLocaleString('vi-VN')}đ</b>
      </div>
      <p className="text-xs text-slate-400">TODO Người 1: StateBadge, AirlockCard, SafeToSpendCard (D1-08)</p>
    </section>
  );
}
