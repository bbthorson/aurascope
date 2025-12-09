
import Sidebar from '@/components/ui/sidebar';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Sidebar />
      <div className="pl-28 min-h-screen">
        {children}
      </div>
    </>
  );
}
