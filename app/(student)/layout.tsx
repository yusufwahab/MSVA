import { AppShell } from "@/components/AppShell";
import { InternshipPopup } from "@/components/InternshipPopup";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell role="STUDENT">
      {children}
      <InternshipPopup />
    </AppShell>
  );
}
