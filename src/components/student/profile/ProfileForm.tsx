'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ProfileInput, StudentProfile, Transaction } from '@/types';
import { useDemo } from '@/components/providers/DemoProvider';
import { apiClient } from '@/lib/apiClient';
import { formatVnd } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { PrivacyModal } from './PrivacyModal';
import { clearProfileInput, loadProfileInput, saveProfileInput, setWelcomeSeen } from './profileStorage';

interface FormState {
  fullName: string; schoolLabel: string;
  monthlyAllowance: number; allowanceDay: number;
  rentPerMonth: number; utilitiesPerMonth: number; foodPerMonth: number;
  mealPrice: number; creditLimit: number; outstandingBalance: number; bnplDueDay: number;
}

const BASE: FormState = {
  fullName: '', schoolLabel: '', monthlyAllowance: 0, allowanceDay: 5,
  rentPerMonth: 0, utilitiesPerMonth: 0, foodPerMonth: 0, mealPrice: 35_000,
  creditLimit: 0, outstandingBalance: 0, bnplDueDay: 10,
};

const SAMPLE: FormState = {
  fullName: 'Minh An', schoolLabel: 'Năm 2, trọ TP.HCM',
  monthlyAllowance: 3_500_000, allowanceDay: 5,
  rentPerMonth: 1_500_000, utilitiesPerMonth: 300_000, foodPerMonth: 1_000_000,
  mealPrice: 35_000, creditLimit: 1_500_000, outstandingBalance: 580_000, bnplDueDay: 10,
};

const DECLARED_NOTE = 'Khai báo khi tạo hồ sơ';

/** Trọ/điện nước/ăn đã khai lần trước: đọc từ giao dịch server của phiên (không phụ thuộc localStorage của máy khác). */
function declaredCosts(self: StudentProfile, transactions: Transaction[]) {
  const rows = transactions.filter((t) => t.studentId === self.id && t.note === DECLARED_NOTE);
  const latest = (category: Transaction['category']) => rows
    .filter((t) => t.category === category)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0]?.amount ?? 0;
  return { rentPerMonth: latest('RENT'), utilitiesPerMonth: latest('UTILITIES'), foodPerMonth: latest('FOOD_ESSENTIAL') };
}

function initialForm(self: StudentProfile | null, transactions: Transaction[]): FormState {
  const stored = loadProfileInput();
  if (self) {
    return {
      ...BASE,
      fullName: self.fullName,
      schoolLabel: self.schoolLabel,
      monthlyAllowance: self.monthlyAllowance,
      allowanceDay: self.allowanceDay,
      mealPrice: self.mealPrice,
      creditLimit: self.baseCreditLimit, // hạn mức gốc, không phải hạn mức đã bị can thiệp hạ xuống
      outstandingBalance: self.outstandingBalance,
      bnplDueDay: self.bnplDueDay,
      ...declaredCosts(self, transactions),
    };
  }
  return stored ? { ...BASE, ...stored } : BASE;
}

function validate(f: FormState): Partial<Record<keyof FormState, string>> {
  const e: Partial<Record<keyof FormState, string>> = {};
  if (f.fullName.trim().length < 1) e.fullName = 'Bạn điền tên giúp mình nhé, biệt danh cũng được.';
  else if (f.fullName.trim().length > 60) e.fullName = 'Tên hơi dài, bạn rút còn 60 ký tự nhé.';
  if (f.schoolLabel.trim().length > 80) e.schoolLabel = 'Phần này hơi dài, bạn rút còn 80 ký tự nhé.';
  if (f.monthlyAllowance <= 0) e.monthlyAllowance = 'Mỗi tháng bạn nhận được bao nhiêu? Điền giúp mình nhé.';
  if (f.mealPrice <= 0) e.mealPrice = 'Một bữa của bạn khoảng bao nhiêu tiền?';
  if (f.allowanceDay < 1 || f.allowanceDay > 28) e.allowanceDay = 'Chọn ngày từ 1 đến 28 giúp mình nhé.';
  if (f.bnplDueDay < 1 || f.bnplDueDay > 28) e.bnplDueDay = 'Chọn ngày từ 1 đến 28 giúp mình nhé.';
  if (f.outstandingBalance > f.creditLimit) e.outstandingBalance = 'Bạn đang nợ nhiều hơn hạn mức. Xem lại hai số này nhé.';
  return e;
}

function MoneyField({ id, label, value, onChange, error, hint }: {
  id: string; label: string; value: number; onChange: (v: number) => void; error?: string; hint?: string;
}) {
  // raw = chuỗi đang gõ (chỉ chữ số); rời ô thì hiện formatVnd.
  const [raw, setRaw] = useState<string | null>(null);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-semibold text-slate-700">{label}</label>
      {hint ? <p className="mb-1 text-[11px] leading-snug text-slate-400">{hint}</p> : null}
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={raw ?? formatVnd(value)}
        onFocus={() => setRaw(value === 0 ? '' : String(value))}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
          setRaw(digits);
          onChange(digits ? Number(digits) : 0);
        }}
        onBlur={() => setRaw(null)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`min-h-11 w-full rounded-xl border bg-white px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 ${
          error ? 'border-danger' : 'border-slate-200'
        }`}
      />
      {error ? <p id={`${id}-error`} className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}

function TextField({ id, label, value, onChange, error, hint, placeholder }: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-semibold text-slate-700">{label}</label>
      {hint ? <p className="mb-1 text-[11px] leading-snug text-slate-400">{hint}</p> : null}
      <input
        id={id}
        type="text"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`min-h-11 w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 ${
          error ? 'border-danger' : 'border-slate-200'
        }`}
      />
      {error ? <p id={`${id}-error`} className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}

function DaySelect({ id, label, value, onChange, error }: {
  id: string; label: string; value: number; onChange: (v: number) => void; error?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[13px] font-semibold text-slate-700">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`min-h-11 w-full rounded-xl border bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 ${
          error ? 'border-danger' : 'border-slate-200'
        }`}
      >
        {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>Ngày {d}</option>
        ))}
      </select>
      {error ? <p id={`${id}-error`} className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}

// Thứ tự ô trên form — dùng để nhảy tới ô lỗi đầu tiên.
const FIELD_ORDER: (keyof FormState)[] = [
  'fullName', 'schoolLabel', 'monthlyAllowance', 'allowanceDay', 'rentPerMonth', 'utilitiesPerMonth',
  'foodPerMonth', 'mealPrice', 'creditLimit', 'outstandingBalance', 'bnplDueDay',
];

/** H4 — form tạo/sửa hồ sơ tự khai. Mọi con số ngân sách lấy từ snapshot server trả về. */
export function ProfileForm() {
  const { state } = useDemo();
  const self = state.profiles.find((p) => p.seedKey === 'self') ?? null;
  // Chế độ thật: hồ sơ self có thể về sau lần render đầu. Đổi key → form khởi tạo lại đúng một lần
  // với dữ liệu đã nạp, không cần setState trong effect.
  return <ProfileFormInner key={self?.id ?? 'no-self'} self={self} />;
}

function ProfileFormInner({ self }: { self: StudentProfile | null }) {
  const router = useRouter();
  const { state, dispatch, selectStudent } = useDemo();

  const [form, setForm] = useState<FormState>(() => initialForm(self, state.transactions));
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const errorKeys = FIELD_ORDER.filter((k) => errors[k]);
  const [consent, setConsent] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaveError(null);
    const nextErrors = validate(form);
    setErrors(nextErrors);
    const firstKey = FIELD_ORDER.find((k) => nextErrors[k]);
    if (firstKey) {
      // Người dùng đang đứng ở cuối form: đưa họ tới đúng ô sai thay vì bắt tự lướt lên.
      const el = document.getElementById(firstKey);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (el as HTMLElement | null)?.focus({ preventScroll: true });
      return;
    }
    if (!state.sessionId) {
      setSaveError('Trang còn đang mở, bạn chờ một nhịp rồi bấm Lưu lại nhé.');
      return;
    }
    setSaving(true);
    const input: ProfileInput = {
      ...form, fullName: form.fullName.trim(), schoolLabel: form.schoolLabel.trim(),
    };
    const res = await apiClient.saveProfile({ sessionId: state.sessionId, input, consent: true });
    setSaving(false);
    if (!res.ok) {
      setSaveError(res.error.messageVi);
      return;
    }
    saveProfileInput(input);
    // Đã có hồ sơ → không bao giờ hiện lại màn chào ở lần tải trang sau.
    setWelcomeSeen();
    dispatch({ type: 'UPSERT_PROFILE', profile: res.data.profile, force: true });
    selectStudent(res.data.profile.id);
    dispatch({
      type: 'PUSH_TOAST',
      toast: {
        id: `profile-${Date.now()}`, kind: 'info', titleVi: 'Đã lưu rồi',
        bodyVi: `Tháng này bạn còn ${formatVnd(res.data.snapshot.saleBudgetCap)} để mua sắm.`,
      },
    });
    router.push('/student');
  }

  async function handleDelete() {
    if (!state.sessionId) {
      setDeleteError('Trang còn đang mở, bạn thử lại sau một nhịp nhé.');
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    const res = await apiClient.deleteProfile({ sessionId: state.sessionId });
    setDeleting(false);
    if (!res.ok) {
      setDeleteError(res.error.messageVi);
      return;
    }
    clearProfileInput();
    setDeleteOpen(false);
    selectStudent(null);
    // Tải lại đúng URL hiện tại (giữ ?session=…) để nạp lại dữ liệu phiên không còn hồ sơ self.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- cần nạp lại cả DemoProvider, router.push không làm mới state phiên.
    window.location.assign(`/student${window.location.search}`);
  }

  return (
    <form onSubmit={handleSubmit} className="pb-8" noValidate>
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
        <h1 className="flex-1 text-right text-sm font-bold text-slate-900">Hồ sơ của mình</h1>
      </header>

      <div className="space-y-3 px-4 pt-4">
        <p className="px-1 text-[13px] leading-relaxed text-slate-600">
          Cứ điền theo số thật của bạn. UniCalm tính trên đúng những gì bạn khai, không đoán thay bạn.
        </p>

        {saveError ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-[13px] font-medium text-rose-800">
            {saveError}
          </div>
        ) : null}

        <Card className="space-y-3.5 bg-white">
          <h2 className="text-sm font-bold text-slate-900">1. Về bạn</h2>
          <TextField id="fullName" label="Bạn tên gì?" hint="Biệt danh cũng được, không cần tên thật" placeholder="VD: Minh An"
            value={form.fullName} onChange={(v) => set('fullName', v)} error={errors.fullName} />
          <TextField id="schoolLabel" label="Trường và chỗ ở" hint="VD: Năm 2, trọ Thủ Đức"
            value={form.schoolLabel} onChange={(v) => set('schoolLabel', v)} error={errors.schoolLabel} />
        </Card>

        <Card className="space-y-3.5 bg-white">
          <h2 className="text-sm font-bold text-slate-900">2. Mỗi tháng tiền vào, tiền ra</h2>
          <MoneyField id="monthlyAllowance" label="Mỗi tháng nhận được" value={form.monthlyAllowance}
            onChange={(v) => set('monthlyAllowance', v)} error={errors.monthlyAllowance} />
          <DaySelect id="allowanceDay" label="Ngày nhận" value={form.allowanceDay}
            onChange={(v) => set('allowanceDay', v)} error={errors.allowanceDay} />
          <MoneyField id="rentPerMonth" label="Tiền trọ" value={form.rentPerMonth}
            onChange={(v) => set('rentPerMonth', v)} />
          <MoneyField id="utilitiesPerMonth" label="Điện nước, mạng" value={form.utilitiesPerMonth}
            onChange={(v) => set('utilitiesPerMonth', v)} />
          <MoneyField id="foodPerMonth" label="Tiền ăn mỗi tháng" value={form.foodPerMonth}
            onChange={(v) => set('foodPerMonth', v)} />
          <MoneyField id="mealPrice" label="Một bữa khoảng" value={form.mealPrice}
            onChange={(v) => set('mealPrice', v)} error={errors.mealPrice} />
        </Card>

        <Card className="space-y-3.5 bg-white">
          <h2 className="text-sm font-bold text-slate-900">3. Ví trả sau của bạn</h2>
          <MoneyField id="creditLimit" label="Hạn mức ví" value={form.creditLimit}
            onChange={(v) => set('creditLimit', v)} />
          <MoneyField id="outstandingBalance" label="Đang nợ bao nhiêu" value={form.outstandingBalance}
            onChange={(v) => set('outstandingBalance', v)} error={errors.outstandingBalance} />
          <DaySelect id="bnplDueDay" label="Ngày phải trả" value={form.bnplDueDay}
            onChange={(v) => set('bnplDueDay', v)} error={errors.bnplDueDay} />
        </Card>

        <Button variant="secondary" block onClick={() => { setForm(SAMPLE); setErrors({}); }}>
          Điền số mẫu cho nhanh
        </Button>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-relaxed text-slate-600">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-brand)]"
            />
            <span>
              Mình đồng ý cho UniCalm lưu những số vừa điền để tính ngân sách cho mình — kể cả gửi ảnh giỏ hàng và tin nhắn mình dán cho Gemini đọc. Chỉ dùng trong cuộc thi MoMo Tech Contest, lưu tới hết 11/12/2026, xoá lúc nào cũng được.
            </span>
          </label>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="mt-2 min-h-11 rounded-xl text-left text-[12px] font-semibold text-brand underline underline-offset-2 hover:text-brand/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            UniCalm lưu gì của mình?
          </button>
        </div>

        {errorKeys.length > 0 ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12px] leading-relaxed text-rose-800">
            Còn {errorKeys.length} ô cần xem lại. Mình vừa đưa bạn tới ô đầu tiên — sửa xong bấm Lưu nhé.
          </div>
        ) : null}

        <Button type="submit" block disabled={!consent || saving}>
          {saving ? 'Đang lưu…' : 'Lưu hồ sơ'}
        </Button>

        {self ? (
          <div className="pt-2">
            <Button variant="danger" block onClick={() => { setDeleteError(null); setDeleteOpen(true); }}>
              Xóa hồ sơ của tôi
            </Button>
          </div>
        ) : null}
      </div>

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} labelledBy="delete-profile-title">
        <div className="px-5 pb-6 pt-2">
          <h2 id="delete-profile-title" className="text-base font-bold text-slate-900">Xoá hồ sơ của mình?</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
            Toàn bộ số liệu bạn tự khai, giao dịch và hóa đơn gắn với hồ sơ này sẽ bị xóa khỏi UniCalm. Bạn có thể tạo lại bất cứ lúc nào.
          </p>
          {deleteError ? (
            <p role="alert" className="mt-2 rounded-xl bg-rose-50 p-2.5 text-xs font-medium text-rose-800">{deleteError}</p>
          ) : null}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)} disabled={deleting}>Giữ hồ sơ</Button>
            <Button variant="danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Đang xoá…' : 'Xoá luôn'}
            </Button>
          </div>
        </div>
      </Modal>
    </form>
  );
}
