/**
 * Nén ảnh phía trình duyệt trước khi gửi Gemini (chủ: Hào).
 * Ảnh gốc không được upload lên server của UniCalm; chỉ chuỗi base64 JPEG đã nén được gửi trong request.
 */
export class ImageCompressError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImageCompressError';
  }
}

export interface CompressedImage {
  mimeType: 'image/jpeg';
  /** Không có tiền tố `data:` — đúng dạng ImagePayload.base64. */
  base64: string;
  previewUrl: string;
}

const MAX_BASE64 = 2_000_000;
const MIME_OK = ['image/jpeg', 'image/png', 'image/webp'];
/** Các nấc thử: cạnh dài tối đa + chất lượng JPEG. */
const ATTEMPTS: [side: number, quality: number][] = [[1280, 0.8], [1024, 0.7], [800, 0.6]];

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ImageCompressError('Ảnh không đọc được. Bạn chọn ảnh JPG/PNG khác nhé.'));
    };
    img.src = url;
  });
}

function draw(img: HTMLImageElement, maxSide: number, quality: number): { base64: string; previewUrl: string } {
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ImageCompressError('Trình duyệt không xử lý được ảnh này. Bạn thử ảnh khác nhé.');
  // Nền trắng để ảnh PNG trong suốt không thành nền đen khi đổi sang JPEG.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  const previewUrl = canvas.toDataURL('image/jpeg', quality);
  return { previewUrl, base64: previewUrl.split(',')[1] ?? '' };
}

export async function compressImage(file: File): Promise<CompressedImage> {
  if (!MIME_OK.includes(file.type)) {
    throw new ImageCompressError('UniCalm chỉ đọc được ảnh JPG, PNG hoặc WebP. Ảnh HEIC từ iPhone, bạn chụp màn hình lại giúp mình nhé.');
  }
  const img = await loadImage(file);
  let last: { base64: string; previewUrl: string } | null = null;
  for (const [side, quality] of ATTEMPTS) {
    last = draw(img, side, quality);
    if (last.base64.length <= MAX_BASE64) {
      return { mimeType: 'image/jpeg', base64: last.base64, previewUrl: last.previewUrl };
    }
  }
  throw new ImageCompressError('Ảnh quá lớn nên chưa gửi được. Bạn chụp lại ở độ phân giải thấp hơn nhé.');
}
