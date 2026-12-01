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
    <section className="space-y-3 p-4">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">Khiên chống lừa đảo</p>
        <h1 className="text-lg font-bold">Tin nhắn này có đáng tin không?</h1>
        <p className="text-xs text-slate-500">Dán tin nhắn, link hoặc ảnh chụp. UniCalm chỉ ra chiêu thao túng và bước tiếp theo của kẻ gian.</p>
      </header>

      <div>
        <p className="mb-1.5 text-xs font-medium text-slate-500">Thử với mẫu thật hay gặp mùa sale:</p>
        <div className="flex flex-wrap gap-1.5">
          {scamSamples.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => pickSample(s.id)}
              disabled={loading}
              className="min-h-11 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium hover:border-brand hover:text-brand disabled:opacity-50"
            >
              {s.labelVi}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="mb-2 grid grid-cols-3 rounded-lg bg-slate-100 p-0.5 text-xs" role="tablist" aria-label="Loại nội dung">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => { setTab(t.id); setInputError(''); }}
              className={`min-h-11 rounded-md py-1.5 font-medium ${tab === t.id ? 'bg-white shadow-sm' : 'text-slate-500'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'text' && (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            placeholder="Dán nội dung tin nhắn Zalo, Messenger, SMS…"
            className="w-full resize-none rounded-xl border border-slate-200 p-2.5 text-sm outline-none focus:border-brand"
            aria-label="Nội dung tin nhắn"
          />
        )}
        {tab === 'link' && (
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Ví dụ: bit.ly/hoantien-0d"
            className="w-full rounded-xl border border-slate-200 p-2.5 text-sm outline-none focus:border-brand"
            aria-label="Đường link"
          />
        )}
        {tab === 'image' && (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 p-5 text-center text-xs text-slate-500 hover:border-brand">
            <span className="text-2xl" aria-hidden>🖼</span>
            {image ? <span className="mt-1 font-medium text-slate-700">{image.name}</span> : <span className="mt-1">Chọn ảnh chụp màn hình (JPG, PNG, WebP)</span>}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
          </label>
        )}
        {inputError && <p className="mt-2 text-xs text-red-600">{inputError}</p>}
        <Button block className="mt-3" onClick={submit} disabled={loading}>
          {loading ? 'Đang phân tích…' : 'Kiểm tra ngay'}
        </Button>
      </div>

      <div ref={resultRef} className="scroll-mt-3" aria-live="polite">
        {loading && (
          <div className="space-y-2"><Skeleton className="h-24" /><Skeleton className="h-32" /><Skeleton className="h-20" /></div>
        )}
        {result.status === 'error' && (
          <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{result.error.messageVi}</div>
        )}
        {result.status === 'success' && <ScamVerdictCard result={result.data} meta={result.meta} sourceText={scanned} />}
      </div>
    </section>
  );
}
