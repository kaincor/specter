import { Sidebar } from "@/components/shell/Sidebar";

export default function PrepLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col md:h-dvh md:flex-row">
      <Sidebar />
      <main className="flex min-h-0 flex-1 flex-col px-5 pt-6 pb-10 md:overflow-y-auto md:px-12 md:pt-14">
        {children}
      </main>
    </div>
  );
}
