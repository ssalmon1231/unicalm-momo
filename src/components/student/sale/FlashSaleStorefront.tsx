'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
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
    <div className="flex min-h-full flex-col">
      <SaleCountdownHeader />
      <InterventionBanner />
      <div className="flex-1 space-y-3 p-3">
        {outcome && (
          <div ref={outcomeRef} className="scroll-mt-3">
            <OutcomeCard outcome={outcome} onClose={ic.clearOutcome} />
          </div>
        )}
        {primaryStudent && (
          <p className="rounded-xl bg-brand-soft px-3 py-2 text-xs text-brand">
            🔒 Ngân sách Sale 12.12 đã tự khóa: <b>{formatVnd(primaryStudent.saleBudgetCap)}</b> · đã dùng {formatVnd(primaryStudent.saleSpent)}
          </p>
        )}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Giá sốc 0h</h2>
          <button
            type="button"
            onClick={() => setSkus(DEFAULT_CART_SKUS.filter((s) => !locked.includes(flashSaleItems.find((i) => i.sku === s)!.category)))}
            className="-mr-1 min-h-11 px-1 text-xs font-medium text-orange-600 hover:underline"
          >
            + Thêm nhanh 3 món hot
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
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
        <div className="sticky bottom-0 z-10 border-t border-slate-200 bg-white px-3 py-2.5 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <p className="text-[11px] text-slate-500">{items.length} món trong giỏ</p>
              <p className="text-base font-bold text-red-600 tabular-nums">{formatVnd(total)}</p>
            </div>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              disabled={ic.busy}
              className="min-h-11 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:bg-slate-300"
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
