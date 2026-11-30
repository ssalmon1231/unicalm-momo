import { PhoneFrame } from '@/components/shell/PhoneFrame';
import { StudentShell } from '@/components/student/shell/StudentShell';

// Chủ file: Hào. Khung điện thoại + thanh điều hướng dưới.
export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="py-6">
      <PhoneFrame>
        <StudentShell>{children}</StudentShell>
      </PhoneFrame>
    </main>
  );
}
