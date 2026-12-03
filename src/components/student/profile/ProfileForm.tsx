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
  fullName: 'Minh An', schoolLabel: 'Sinh viên năm 2 · ở trọ TP.HCM',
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
  if (f.fullName.trim().length < 1) e.fullName = 'Bạn nhập tên (biệt danh cũng được) nhé.';
  else if (f.fullName.trim().length > 60) e.fullName = 'Tên tối đa 60 ký tự.';
  if (f.schoolLabel.trim().length > 80) e.schoolLabel = 'Trường / tình trạng tối đa 80 ký tự.';
  if (f.monthlyAllowance <= 0) e.monthlyAllowance = 'Tiền nhận mỗi tháng phải lớn hơn 0.';
  if (f.mealPrice <= 0) e.mealPrice = 'Giá một bữa phải lớn hơn 0.';
  if (f.allowanceDay < 1 || f.allowanceDay > 28) e.allowanceDay = 'Ngày nhận trợ cấp phải từ 1 đến 28.';
  if (f.bnplDueDay < 1 || f.bnplDueDay > 28) e.bnplDueDay = 'Ngày đến hạn trả sau phải từ 1 đến 28.';
  if (f.outstandingBalance > f.creditLimit) e.outstandingBalance = 'Dư nợ không được lớn hơn hạn mức.';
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
    if (Object.keys(nextErrors).length > 0) return;
    if (!state.sessionId) {
      setSaveError('Phiên đang tải, bạn đợi một chút rồi bấm Lưu lại nhé.');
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
        id: `profile-${Date.now()}`, kind: 'info', titleVi: 'Đã lưu hồ sơ',
        bodyVi: `Ngân sách mua sắm an toàn tháng này của bạn: ${formatVnd(res.data.snapshot.saleBudgetCap)}.`,
      },
    });
    router.push('/student');
  }

  async function handleDelete() {
    if (!state.sessionId) {
      setDeleteError('Phiên đang tải, bạn thử lại nhé.');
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
        <h1 className="flex-1 text-right text-sm font-bold text-slate-900">Hồ sơ của tôi</h1>
      </header>

      <div className="space-y-3 px-4 pt-4">
        <p className="px-1 text-[13px] leading-relaxed text-slate-600">
          Khai đúng số tiền bạn đang có. UniCalm dùng đúng các số này để tính ngân sách, không đoán thay bạn.
        </p>

        {saveError ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-[13px] font-medium text-rose-800">
            {saveError}
          </div>
        ) : null}

        <Card className="space-y-3.5 bg-white">
          <h2 className="text-sm font-bold text-slate-900">1. Bạn là ai</h2>
          <TextField id="fullName" label="Tên gọi" hint="Biệt danh cũng được" placeholder="VD: Minh An"
            value={form.fullName} onChange={(v) => set('fullName', v)} error={errors.fullName} />
          <TextField id="schoolLabel" label="Trường / tình trạng" hint="VD: Sinh viên năm 2 · ở trọ Thủ Đức"
            value={form.schoolLabel} onChange={(v) => set('schoolLabel', v)} error={errors.schoolLabel} />
        </Card>

        <Card className="space-y-3.5 bg-white">
          <h2 className="text-sm font-bold text-slate-900">2. Tiền vào, tiền ra mỗi tháng</h2>
          <MoneyField id="monthlyAllowance" label="Tiền nhận mỗi tháng" value={form.monthlyAllowance}
            onChange={(v) => set('monthlyAllowance', v)} error={errors.monthlyAllowance} />
          <DaySelect id="allowanceDay" label="Ngày nhận trợ cấp" value={form.allowanceDay}
            onChange={(v) => set('allowanceDay', v)} error={errors.allowanceDay} />
          <MoneyField id="rentPerMonth" label="Tiền trọ mỗi tháng" value={form.rentPerMonth}
            onChange={(v) => set('rentPerMonth', v)} />
          <MoneyField id="utilitiesPerMonth" label="Điện nước, mạng mỗi tháng" value={form.utilitiesPerMonth}
            onChange={(v) => set('utilitiesPerMonth', v)} />
          <MoneyField id="foodPerMonth" label="Ăn uống thiết yếu mỗi tháng" value={form.foodPerMonth}
            onChange={(v) => set('foodPerMonth', v)} />
          <MoneyField id="mealPrice" label="Giá một bữa (mặc định)" value={form.mealPrice}
            onChange={(v) => set('mealPrice', v)} error={errors.mealPrice} />
        </Card>

        <Card className="space-y-3.5 bg-white">
          <h2 className="text-sm font-bold text-slate-900">3. Ví trả sau</h2>
          <MoneyField id="creditLimit" label="Hạn mức Ví trả sau" value={form.creditLimit}
            onChange={(v) => set('creditLimit', v)} />
          <MoneyField id="outstandingBalance" label="Dư nợ hiện tại" value={form.outstandingBalance}
            onChange={(v) => set('outstandingBalance', v)} error={errors.outstandingBalance} />
          <DaySelect id="bnplDueDay" label="Ngày đến hạn mỗi tháng" value={form.bnplDueDay}
            onChange={(v) => set('bnplDueDay', v)} error={errors.bnplDueDay} />
        </Card>

        <Button variant="secondary" block onClick={() => { setForm(SAMPLE); setErrors({}); }}>
          Điền thử số mẫu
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
              Tôi đồng ý cho UniCalm lưu và xử lý các số liệu trên (kể cả gửi nội dung đã nhập, ảnh giỏ hàng, tin nhắn cần kiểm tra cho Gemini AI) để phân tích chi tiêu cho tôi. Dữ liệu chỉ dùng trong cuộc thi MoMo Tech Contest, lưu đến hết 11/12/2026, tôi có thể xóa bất cứ lúc nào.
            </span>
          </label>
          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="mt-2 min-h-11 rounded-xl text-left text-[12px] font-semibold text-brand underline underline-offset-2 hover:text-brand/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Xem chi tiết về dữ liệu của bạn
          </button>
        </div>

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
          <h2 id="delete-profile-title" className="text-base font-bold text-slate-900">Xóa hồ sơ của tôi?</h2>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
            Toàn bộ số liệu bạn tự khai, giao dịch và hóa đơn gắn với hồ sơ này sẽ bị xóa khỏi UniCalm. Bạn có thể tạo lại bất cứ lúc nào.
          </p>
          {deleteError ? (
            <p role="alert" className="mt-2 rounded-xl bg-rose-50 p-2.5 text-xs font-medium text-rose-800">{deleteError}</p>
          ) : null}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)} disabled={deleting}>Giữ hồ sơ</Button>
            <Button variant="danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Đang xóa…' : 'Xóa hồ sơ'}
            </Button>
          </div>
        </div>
      </Modal>
    </form>
  );
}
