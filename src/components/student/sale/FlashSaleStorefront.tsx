'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { CartItem, Order } from '@/types';
import { flashSaleItems, DEFAULT_CART_SKUS } from '@/lib/seedData';
import { useDemo } from '@/components/providers/DemoProvider';
import { formatVnd } from '@/lib/format';
import { InterventionBanner } from '../home/InterventionBanner';
import { useCheckoutInterceptor } from '../friction/useCheckoutInterceptor';
import { SmartFrictionModal } from '../friction/SmartFrictionModal';
import { ProductCard } from './ProductCard';
import { CheckoutSheet } from './CheckoutSheet';
import { SaleCountdownHeader } from './SaleCountdownHeader';
import { OutcomeCard } from './OutcomeCard';

export function FlashSaleStorefront() {
  const { primaryStudent } = useDemo();
  const [skus, setSkus] = useState<string[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [installmentMonths, setInstallmentMonths] = useState<1 | 3>(1);
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);
  const ic = useCheckoutInterceptor();

  const locked = primaryStudent?.lockedCategories ?? [];
  const items: CartItem[] = useMemo(
    () => flashSaleItems.filter((i) => skus.includes(i.sku))
      .map(({ sku, nameVi, price, originalPrice }) => ({ sku, nameVi, price, originalPrice, qty: 1 })),
    [skus],
  );
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);

  const toggle = (sku: string) => setSkus((xs) => (xs.includes(sku) ? xs.filter((x) => x !== sku) : [...xs, sku]));

  const pay = async () => {
    const order: Order = { items, total, paymentMethod: 'BNPL', installmentMonths };
    setPendingOrder(order);
    setSheetOpen(false);
    await ic.startCheckout(order);
  };

  const decide = async (d: Parameters<typeof ic.decide>[0]) => {
    await ic.decide(d);
  };

  // Đổi sinh viên (ô chọn trên TopBar): bỏ giỏ và kết quả của người trước.
  const studentId = primaryStudent?.id;
  const [shownStudentId, setShownStudentId] = useState(studentId);
  if (studentId !== shownStudentId) {
    setShownStudentId(studentId);
    setSkus([]);
    setSheetOpen(false);
    setPendingOrder(null);
    ic.clearOutcome();
  }

  // Cập nhật giỏ theo kết quả
  const outcome = ic.outcome;
  const [handled, setHandled] = useState<typeof outcome>(null);
  if (outcome && outcome !== handled) {
    setHandled(outcome);
    if (outcome.kind === 'PROCEED') setSkus([]);
    if (outcome.kind === 'REDUCE') setSkus(outcome.order.items.map((i) => i.sku));
  }

  // Thẻ kết quả nằm đầu trang, trong khi người dùng đang cuộn ở lưới sản phẩm: kéo nó vào tầm nhìn.
  const outcomeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (outcome) outcomeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [outcome]);

  return (
    <div className="flex min-h-full flex-col bg-orange-50/40">
      <SaleCountdownHeader />
      <InterventionBanner />

      <div className="flex-1 space-y-3 p-3">
        {outcome && (
          <div ref={outcomeRef} className="calm-fade-in scroll-mt-3">
            <OutcomeCard outcome={outcome} onClose={ic.clearOutcome} />
          </div>
        )}

        <Link
          href="/student/upload"
          className="flex min-h-11 items-center justify-between gap-2 rounded-2xl border border-brand/15 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-brand/40 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <span className="truncate">📷 Có giỏ hàng thật? Chụp / tải ảnh giỏ hàng</span>
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7.5 5l5 5-5 5" />
          </svg>
        </Link>

        {/* Thanh UniCalm đi kèm bên trong sàn sale ồn ào */}
        {primaryStudent && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-brand/15 bg-white/95 px-3 py-2.5 shadow-xs">
            <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4.5" y="9" width="11" height="8" rx="2.5" />
                <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
              </svg>
            </span>
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-semibold text-slate-800">
                UniCalm khóa ngân sách: <span className="font-bold text-brand tabular-nums">{formatVnd(primaryStudent.saleBudgetCap)}</span>
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                Đã dùng {formatVnd(primaryStudent.saleSpent)} · Tự bật khoảng lặng nếu vượt mức
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5">
            <span aria-hidden className="text-base">🔥</span>
            <h2 className="text-sm font-bold text-slate-900">Giá sốc 0h</h2>
          </div>
          <button
            type="button"
            onClick={() => setSkus(DEFAULT_CART_SKUS.filter((s) => !locked.includes(flashSaleItems.find((i) => i.sku === s)!.category)))}
            className="inline-flex min-h-11 items-center rounded-full border border-orange-300 bg-white px-3 text-xs font-bold text-orange-600 shadow-xs transition hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            + Thêm nhanh 3 món hot
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pb-1">
          {flashSaleItems.map((item) => (
            <ProductCard
              key={item.sku}
              item={item}
              inCart={skus.includes(item.sku)}
              locked={locked.includes(item.category)}
              onToggle={() => toggle(item.sku)}
            />
          ))}
        </div>
      </div>

      {items.length > 0 && (
        <div className="sticky bottom-0 z-10 border-t border-orange-200/80 bg-white/96 px-3.5 py-2.5 shadow-[0_-10px_24px_-12px_rgb(234_88_12/0.25)] backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <span aria-hidden className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 8h12l-1 12H7L6 8z" />
                  <path d="M9 8V6a3 3 0 0 1 6 0v2" />
                </svg>
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e11d48] px-1 text-[10px] font-bold text-white tabular-nums">
                  {items.length}
                </span>
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">{items.length} món trong giỏ</p>
                <p className="truncate text-base font-bold text-[#dc2626] tabular-nums">{formatVnd(total)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              disabled={ic.busy}
              className="min-h-11 shrink-0 rounded-2xl bg-gradient-to-r from-orange-500 to-[#e11d48] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_18px_-8px_rgb(225_29_72/0.65)] transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:bg-slate-300 disabled:shadow-none"
            >
              {ic.busy ? 'Đang xử lý…' : 'Mua ngay'}
            </button>
          </div>
        </div>
      )}

      <CheckoutSheet
        open={sheetOpen}
        items={items}
        total={total}
        installmentMonths={installmentMonths}
        onInstallmentChange={setInstallmentMonths}
        onRemove={toggle}
        onClose={() => setSheetOpen(false)}
        onPay={() => void pay()}
        busy={ic.busy}
      />
      <SmartFrictionModal
        modal={ic.modal}
        analysis={ic.analysis}
        order={pendingOrder}
        judgeMode={ic.judgeMode}
        totalSeconds={ic.totalSeconds}
        onAnswer={ic.answer}
        onSkip={ic.skip}
        onDecide={(d) => void decide(d)}
        onRetry={ic.retryAnalyze}
      />
    </div>
  );
}
