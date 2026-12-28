import { DashboardShell } from '@/components/layout/DashboardShell';

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return <DashboardShell>{children}</DashboardShell>;
}
