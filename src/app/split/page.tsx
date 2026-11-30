import { SplitPhone } from '@/components/shell/SplitPhone';
import { WorkspaceRadar } from '@/components/workspace/WorkspaceRadar';
import StudentHomePage from '@/app/(student)/student/page';
import { StudentShell } from '@/components/student/shell/StudentShell';

// Chủ file: Tuấn. Workspace bên trái, Tab Sinh viên trong khung điện thoại bên phải (≥ 1280px).
export default function SplitPage() {
  return (
    <main className="grid items-start gap-6 p-6 xl:grid-cols-[1fr_400px]">
      <WorkspaceRadar compact />
      <div className="xl:sticky xl:top-16"><SplitPhone fallback={<StudentShell><StudentHomePage /></StudentShell>} /></div>
    </main>
  );
}
