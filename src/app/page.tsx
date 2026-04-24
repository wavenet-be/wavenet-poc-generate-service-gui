import { info, endpoints } from "@/lib/contract";
import TopNav from "@/components/TopNav";
import AppShell from "@/components/AppShell";

export default function Home() {
  return (
    <>
      <TopNav info={info} />
      <main className="flex flex-1 flex-col overflow-hidden pt-14">
        <AppShell endpoints={endpoints} />
      </main>
    </>
  );
}
