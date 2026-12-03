'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import type { AnalyzeSaleResponse, AsyncState, ImagePayload, Order } from '@/types';
import { apiClient } from '@/lib/apiClient';
import { formatVnd } from '@/lib/format';
import { compressImage, ImageCompressError, type CompressedImage } from '@/lib/imageCompress';
import { useDemo } from '@/components/providers/DemoProvider';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { AiSourceTag } from '@/components/ui/AiSourceTag';
import { useCheckoutInterceptor } from '@/components/student/friction/useCheckoutInterceptor';
import { SmartFrictionModal } from '@/components/student/friction/SmartFrictionModal';
import { OutcomeCard } from '@/components/student/sale/OutcomeCard';

/** H2 + V4 — chụp/tải ảnh giỏ hàng → AI đọc → sửa tổng → Smart Friction → kết quả. */
export function CartUpload() {
  const { state, primaryStudent } = useDemo();
  const ic = useCheckoutInterceptor();
  const fileRef = useRef<HTMLInputElement>(null);
  // Tăng mỗi lần chọn ảnh; kết quả của lần cũ về muộn sẽ bị bỏ qua.
  const requestSeq = useRef(0);

  const [compressed, setCompressed] = useState<CompressedImage | null>(null);
  const [ocr, setOcr] = useState<AsyncState<AnalyzeSaleResponse>>({ status: 'idle' });
  const [total, setTotal] = useState(0);
  const [totalRaw, setTotalRaw] = useState<string | null>(null);
  const [inputError, setInputError] = useState('');
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);

  const reading = ocr.status === 'loading';
  // Chưa có phiên/hồ sơ thì chưa cho chọn ảnh (tránh báo "Phiên đang tải" ngay sau khi mở trang).
  const ready = Boolean(state.sessionId && primaryStudent);
  const data = ocr.status === 'success' ? ocr.data : null;
  const ex = data?.extraction ?? null;
  const readable = !!ex && ex.imageKind === 'cart' && ex.confidence >= 0.5 && ex.items.length > 0;
  const itemsSum = ex ? ex.items.reduce((s, i) => s + i.price * i.qty, 0) : 0;

  const resetAll = () => {
    requestSeq.current += 1;
    ic.clearOutcome();
    setCompressed(null);
    setOcr({ status: 'idle' });
    setTotal(0);
    setTotalRaw(null);
    setInputError('');
    setPendingOrder(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  async function readImage(image: CompressedImage, seq: number) {
    if (!state.sessionId || !primaryStudent) {
      setInputError('Trang còn đang mở, bạn đợi một nhịp rồi chọn ảnh lại nhé.');
      return;
    }
    setOcr({ status: 'loading', startedAt: Date.now() });
    const payload: ImagePayload = { mimeType: image.mimeType, base64: image.base64 };
    const res = await apiClient.analyzeSale({
      sessionId: state.sessionId, studentId: primaryStudent.id, mode: 'UPLOAD', image: payload,
    });
    if (seq !== requestSeq.current) return; // người dùng đã chọn ảnh khác trong lúc chờ
    if (!res.ok) {
      setOcr({ status: 'error', error: res.error });
      setInputError(res.error.messageVi);
      return;
    }
    setOcr({ status: 'success', data: res.data, meta: res.meta });
    // Model có thể trả 0 khi không thấy "Tổng thanh toán" → coi như chưa đọc được, dùng tổng các món.
    const detected = res.data.extraction?.totalDetected ?? 0;
    setTotal(detected > 0 ? detected : res.data.orderTotal);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const seq = ++requestSeq.current;
    setInputError('');
    setOcr({ status: 'idle' });
    setPendingOrder(null);
    ic.clearOutcome();
    setTotal(0);
    try {
      const image = await compressImage(file);
      if (seq !== requestSeq.current) return;
      setCompressed(image);
      await readImage(image, seq);
    } catch (e) {
      if (seq !== requestSeq.current) return;
      setCompressed(null);
      setInputError(e instanceof ImageCompressError ? e.message : 'Ảnh không đọc được. Bạn chọn ảnh JPG/PNG khác nhé.');
    }
  }

  function buildOrder(): Order {
    if (ex && ex.items.length > 0 && itemsSum === total) {
      return { items: ex.items, total, paymentMethod: 'BNPL', installmentMonths: 1 };
    }
    return {
      items: [{ sku: 'UPLOAD-TOTAL', nameVi: 'Giỏ hàng tải lên', price: total, originalPrice: total, qty: 1 }],
      total, paymentMethod: 'BNPL', installmentMonths: 1,
    };
  }

  async function check() {
    if (total <= 0) {
      setInputError('Bạn nhập tổng tiền giỏ hàng nhé.');
      return;
    }
    setInputError('');
    const order = buildOrder();
    setPendingOrder(order);
    await ic.startCheckout(order);
  }

  const outcome = ic.outcome;

  return (
    <div className="pb-6">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-slate-200/80 bg-white/95 px-4 py-2.5 backdrop-blur">
        <Link
          href="/student"
          className="flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12.5 5l-5 5 5 5" />
          </svg>
          Trang chủ
        </Link>
        <h1 className="flex-1 text-right text-sm font-bold text-slate-900">Chụp giỏ hàng</h1>
      </header>

      <div className="space-y-3 px-4 pt-4">
        {outcome && (
          <div className="calm-fade-in">
            <OutcomeCard outcome={outcome} onClose={resetAll} />
          </div>
        )}

        <p className="px-1 text-[13px] leading-relaxed text-slate-600">
          Chụp màn hình giỏ hàng Shopee, TikTok Shop… UniCalm đọc món và tổng tiền, rồi báo trước khi bạn vượt ngân sách.
        </p>

        <input
          ref={fileRef}
          id="cart-image"
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          disabled={reading || !ready}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ''; // chọn lại đúng ảnh vừa chọn vẫn kích hoạt onChange
            void onFile(file);
          }}
        />

        <label
          htmlFor="cart-image"
          aria-disabled={reading || !ready}
          className={`flex min-h-[168px] flex-col items-center justify-center gap-2 rounded-[1.5rem] border-2 border-dashed border-brand/35 bg-brand-soft/40 p-4 text-center transition hover:border-brand hover:bg-brand-soft/70 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${
            reading || !ready ? 'pointer-events-none opacity-60' : 'cursor-pointer'
          }`}
        >
          {compressed ? (
            // eslint-disable-next-line @next/next/no-img-element -- ảnh xem trước cục bộ (data URL), không cần tối ưu của next/image
            <img src={compressed.previewUrl} alt="Ảnh giỏ hàng đã chọn" className="max-h-56 w-auto max-w-full rounded-xl object-contain shadow-xs" />
          ) : (
            <>
              <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand shadow-xs ring-1 ring-brand/15">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8z" />
                  <circle cx="12" cy="13" r="3.2" />
                </svg>
              </span>
              <span className="text-sm font-bold text-slate-800">Bấm để chụp hoặc chọn ảnh</span>
              <span className="text-[11px] text-slate-500">Ảnh giỏ hàng hoặc trang thanh toán · JPG, PNG, WebP</span>
            </>
          )}
        </label>

        {!ready ? (
          <p className="px-1 text-[11px] text-slate-400">Đang mở, bạn đợi một nhịp nhé…</p>
        ) : null}

        {compressed && (
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={reading}>
              Chọn ảnh khác
            </Button>
            <Button variant="ghost" onClick={resetAll} disabled={reading}>Bỏ ảnh</Button>
          </div>
        )}

        <p className="px-1 text-[11px] leading-relaxed text-slate-400">
          Ảnh được gửi tới Gemini AI để phân tích, không lưu ảnh.
        </p>

        {inputError && (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-[13px] font-medium text-rose-800">
            {inputError}
          </div>
        )}

        {reading && (
          <div aria-live="polite" className="rounded-2xl border border-brand/15 bg-white p-4">
            <p className="text-sm font-bold text-slate-900">Đang đọc giỏ của bạn…</p>
            <p className="mt-0.5 text-xs text-slate-500">Mất khoảng 5–12 giây. Bạn giữ trang này nhé.</p>
            <div className="mt-3 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        )}

        {ocr.status === 'error' && !reading && (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-800">
            {ocr.error.messageVi}
          </div>
        )}

        {data && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Mình đọc được thế này</h2>
              {ocr.status === 'success' && <AiSourceTag source={ocr.meta.source} />}
            </div>

            {readable && ex ? (
              <>
                <ul className="mt-2 divide-y divide-slate-100 text-[13px]">
                  {ex.items.map((it) => (
                    <li key={it.sku} className="flex items-start justify-between gap-3 py-1.5">
                      <span className="min-w-0 flex-1 text-slate-700">
                        {it.nameVi}
                        {it.qty > 1 ? <span className="text-slate-400"> × {it.qty}</span> : null}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-slate-900">{formatVnd(it.price)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-500">
                  <span>Tổng các món đọc được</span>
                  <span className="font-bold text-slate-800 tabular-nums">{formatVnd(itemsSum)}</span>
                </p>
              </>
            ) : (
              <p className="mt-2 rounded-xl bg-amber-50 p-2.5 text-[13px] leading-relaxed text-amber-900">
                Mình chưa đọc rõ ảnh này. Bạn nhập tổng tiền bên dưới giúp mình nhé — mình vẫn tính được ngay.
              </p>
            )}
          </div>
        )}

        {compressed && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
            <label htmlFor="cart-total" className="mb-1 block text-[13px] font-semibold text-slate-700">
              {ex?.totalSource === 'items' ? 'Tổng tiền (mình tạm cộng)' : 'Tổng tiền giỏ hàng'}
            </label>
            {ex?.totalSource === 'items' ? (
              <p className="mb-1.5 rounded-lg bg-amber-50 px-2 py-1.5 text-[11px] leading-relaxed text-amber-900">
                Ảnh này không có dòng tổng, nên mình chỉ cộng {ex.items.length} món đọc được. Nếu giỏ còn món
                khác, bạn nhập số tiền ở nút “Thanh toán” cho đúng nhé.
              </p>
            ) : (
              <p className="mb-1 text-[11px] text-slate-400">
                {ex?.totalSource === 'screen'
                  ? 'Đọc từ dòng tổng trên ảnh. Sai chỗ nào bạn sửa giúp mình.'
                  : 'Nhập số tiền ở nút “Thanh toán” của sàn.'}
              </p>
            )}
            <input
              id="cart-total"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={totalRaw ?? formatVnd(total)}
              onFocus={() => setTotalRaw(total === 0 ? '' : String(total))}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
                setTotalRaw(digits);
                setTotal(digits ? Number(digits) : 0);
              }}
              onBlur={() => setTotalRaw(null)}
              disabled={reading}
              className={`min-h-11 w-full rounded-xl border bg-white px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50 disabled:text-slate-400 ${
                ex?.totalSource === 'items' ? 'border-amber-300' : 'border-slate-200'
              }`}
            />
          </div>
        )}

        {compressed && (
          <Button block onClick={() => void check()} disabled={reading || ic.busy || total <= 0}>
            {ic.busy ? 'Đang xem…' : 'Xem có nên mua không'}
          </Button>
        )}
      </div>

      <SmartFrictionModal
        modal={ic.modal}
        analysis={ic.analysis}
        order={pendingOrder}
        judgeMode={ic.judgeMode}
        totalSeconds={ic.totalSeconds}
        onAnswer={ic.answer}
        onSkip={ic.skip}
        onDecide={(d) => void ic.decide(d)}
        onRetry={ic.retryAnalyze}
      />
    </div>
  );
}
