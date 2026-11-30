import { PhoneFrame } from '@/components/shell/PhoneFrame';
import { WorkspaceRadar } from '@/components/workspace/WorkspaceRadar';
import StudentHomePage from '@/app/(student)/student/page';

// Chủ file: Người 3. Workspace bên trái, Tab Sinh viên trong khung điện thoại bên phải (≥ 1280px).
export default function SplitPage() {
  return (
    <main className="grid gap-6 p-6 xl:grid-cols-[1fr_400px]">
      <WorkspaceRadar />
      <div><PhoneFrame><StudentHomePage /></PhoneFrame></div>
    </main>
  );
}
