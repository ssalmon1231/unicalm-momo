'use client';
import { useEffect, useRef, useState } from 'react';
import type { AsyncState, ImagePayload, ScamInput, ScanScamResponse } from '@/types';
import { apiClient } from '@/lib/apiClient';
import { scamSamples } from '@/lib/seedData';
import { useDemo } from '@/components/providers/DemoProvider';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ScamVerdictCard } from './ScamVerdictCard';

type Tab = 'text' | 'link' | 'image';
const TABS: { id: Tab; label: string }[] = [
  { id: 'text', label: 'Văn bản' },
  { id: 'link', label: 'Link' },
  { id: 'image', label: 'Ảnh' },
];
const now = () => Date.now();
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MIME_OK = ['image/jpeg', 'image/png', 'image/webp'] as const;

function readImage(file: File): Promise<ImagePayload> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve({ mimeType: file.type as ImagePayload['mimeType'], base64: String(r.result).split(',')[1] ?? '' });
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function TabIcon({ id }: { id: Tab }) {
  if (id === 'text') {
    return (
      <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3.5 4.5h11M3.5 9h11M3.5 13.5h7" />
      </svg>
    );
  }
  if (id === 'link') {
    return (
      <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7.5 10.5l3-3M6.2 11.8l-1.4 1.4a2.5 2.5 0 0 1-3.5-3.5l1.4-1.4M11.8 6.2l1.4-1.4a2.5 2.5 0 0 1 3.5 3.5l-1.4 1.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 18" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="3.5" width="13" height="11" rx="2.2" />
      <circle cx="6.5" cy="7.2" r="1.1" fill="currentColor" stroke="none" />
      <path d="M3.5 12.5l3.5-3 2.5 2.2 2.2-1.8 2.8 2.6" />
    </svg>
  );
}

export function ScamShield() {
  const { state, primaryStudent } = useDemo();
  const [tab, setTab] = useState<Tab>('text');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [image, setImage] = useState<{ payload: ImagePayload; name: string } | null>(null);
  const [inputError, setInputError] = useState('');
  const [scanned, setScanned] = useState('');
  const [result, setResult] = useState<AsyncState<ScanScamResponse>>({ status: 'idle' });

  const scan = async (input: ScamInput, shownText: string) => {
    if (!state.sessionId) return setInputError('Đang kết nối phiên demo, bạn thử lại sau một giây nhé.');
    setInputError('');
    setScanned(shownText);
    setResult({ status: 'loading', startedAt: now() });
    const res = await apiClient.scanScam({ sessionId: state.sessionId ?? '', studentId: primaryStudent?.id ?? '', input });
    setResult(res.ok ? { status: 'success', data: res.data, meta: res.meta } : { status: 'error', error: res.error });
  };

  const submit = () => {
    if (tab === 'text') {
      if (!text.trim()) return setInputError('Bạn dán nội dung tin nhắn cần kiểm tra vào ô trên nhé.');
      return void scan({ kind: 'text', text: text.trim() }, text.trim());
    }
    if (tab === 'link') {
      if (!url.trim()) return setInputError('Bạn dán đường link cần kiểm tra nhé.');
      return void scan({ kind: 'link', url: url.trim() }, url.trim());
    }
    if (!image) return setInputError('Bạn chọn ảnh chụp màn hình tin nhắn nhé.');
    return void scan({ kind: 'image', image: image.payload }, '');
  };

  const onFile = async (file: File | undefined) => {
    setInputError('');
    if (!file) return;
    if (!(MIME_OK as readonly string[]).includes(file.type)) {
      setImage(null);
      return setInputError('UniCalm chỉ đọc được ảnh JPG, PNG hoặc WebP. Ảnh HEIC từ iPhone, bạn chụp màn hình lại giúp mình nhé.');
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImage(null);
      return setInputError('Ảnh lớn hơn 4MB. Bạn cắt bớt hoặc chụp màn hình lại nhé.');
    }
    setImage({ payload: await readImage(file), name: file.name });
  };

  const pickSample = (id: string) => {
    const s = scamSamples.find((x) => x.id === id);
    if (!s) return;
    setTab('text');
    setText(s.text);
    void scan({ kind: 'text', text: s.text }, s.text);
  };

  // Đổi sinh viên: kết quả cũ thuộc về người trước, xóa đi.
  const studentId = primaryStudent?.id;
  const [shownStudentId, setShownStudentId] = useState(studentId);
  if (studentId !== shownStudentId) {
    setShownStudentId(studentId);
    setResult({ status: 'idle' });
    setScanned('');
    setInputError('');
  }

  // Kết quả hiện dưới form, ngoài khung nhìn: cuộn tới khi bắt đầu phân tích và khi có kết quả.
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result.status !== 'idle') resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [result.status]);

  const loading = result.status === 'loading';

  return (
    <section className="pb-5">
      {/* Khối đầu trang: Khiên bảo vệ dịu màu oải hương */}
      <header className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-br from-calm-lavender via-white to-calm-blush/70 px-4 pb-5 pt-4">
        <span aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-violet-200/45 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 ring-1 ring-violet-200/80">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-violet-500" />
              Khiên chống lừa đảo
            </span>
            <h1 className="mt-2 text-lg font-bold leading-snug tracking-tight text-slate-900">
              Tin nhắn này có đáng tin không?
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Dán tin nhắn, link hoặc ảnh chụp. UniCalm chỉ ra chiêu thao túng và bước tiếp theo của kẻ gian.
            </p>
          </div>
          <div aria-hidden className="calm-float flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-[0_8px_20px_-10px_rgb(91_70_144/0.4)] ring-1 ring-violet-200/70">
            <svg viewBox="0 0 36 36" className="h-9 w-9 text-violet-700" fill="none">
              <path d="M18 4l11 4.5v7.8c0 7.1-4.6 12.6-11 15.2-6.4-2.6-11-8.1-11-15.2V8.5L18 4z" fill="#f4f1fa" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <path d="M13.5 18l3 3 6-6.2" stroke="#a50064" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Mẫu thử nhanh mùa sale */}
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Thử nhanh mẫu hay gặp mùa sale
          </p>
          <div className="grid grid-cols-1 gap-2">
            {scamSamples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => pickSample(s.id)}
                disabled={loading}
                className="group flex min-h-11 items-center gap-2.5 rounded-2xl border border-slate-200/85 bg-white px-3 py-2.5 text-left shadow-xs transition hover:border-brand/45 hover:bg-brand-soft/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50"
              >
                <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-calm-lavender text-sm">
                  {s.id === 'fake-shipper' ? '📦' : '💳'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-800 group-hover:text-brand">{s.labelVi}</span>
                  <span className="block truncate text-[11px] text-slate-500">{s.text}</span>
                </span>
                <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand">Quét thử</span>
              </button>
            ))}
          </div>
        </div>

        {/* Form nhập liệu */}
        <div className="rounded-[1.5rem] border border-slate-200/80 bg-white p-3.5 shadow-[0_8px_24px_-16px_rgb(33_29_41/0.14)]">
          <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 text-xs" role="tablist" aria-label="Loại nội dung">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => { setTab(t.id); setInputError(''); }}
                  className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl py-1.5 font-semibold transition focus-visible:outline-2 focus-visible:outline-brand ${
                    active ? 'bg-white text-brand shadow-xs' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <TabIcon id={t.id} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {tab === 'text' && (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              placeholder="Dán nội dung tin nhắn Zalo, Messenger, SMS…"
              className="w-full resize-none rounded-2xl border border-slate-200 bg-calm-paper/65 p-3 text-sm leading-relaxed text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand focus:bg-white"
              aria-label="Nội dung tin nhắn"
            />
          )}

          {tab === 'link' && (
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Ví dụ: bit.ly/hoantien-0d"
              className="min-h-11 w-full rounded-2xl border border-slate-200 bg-calm-paper/65 px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand focus:bg-white"
              aria-label="Đường link"
            />
          )}

          {tab === 'image' && (
            <label className="flex min-h-[124px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-calm-paper/60 p-5 text-center text-xs text-slate-500 transition hover:border-brand hover:bg-brand-soft/20">
              <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-violet-700 shadow-xs ring-1 ring-slate-200/80">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="3" />
                  <circle cx="8.5" cy="10" r="1.5" />
                  <path d="M21 15l-4.5-4.5-5 5-2.5-2.5L3 18" />
                </svg>
              </span>
              {image ? (
                <span className="mt-2 max-w-full truncate rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">
                  ✓ {image.name}
                </span>
              ) : (
                <>
                  <span className="mt-2 font-semibold text-slate-700">Chọn ảnh chụp màn hình</span>
                  <span className="mt-0.5 text-[11px] text-slate-400">Hỗ trợ JPG, PNG, WebP · Tối đa 4MB</span>
                </>
              )}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
            </label>
          )}

          {inputError && (
            <p className="mt-2.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {inputError}
            </p>
          )}

          <Button block className="mt-3" onClick={submit} disabled={loading}>
            {loading ? 'Đang phân tích…' : 'Kiểm tra ngay'}
          </Button>
        </div>

        <div ref={resultRef} className="scroll-mt-3" aria-live="polite">
          {loading && (
            <div className="space-y-2.5">
              <Skeleton className="h-28" />
              <Skeleton className="h-32" />
              <Skeleton className="h-24" />
            </div>
          )}
          {result.status === 'error' && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              {result.error.messageVi}
            </div>
          )}
          {result.status === 'success' && <ScamVerdictCard result={result.data} meta={result.meta} sourceText={scanned} />}
        </div>
      </div>
    </section>
  );
}
