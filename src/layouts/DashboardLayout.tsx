import { Outlet } from "react-router-dom";
import Sidebar from "../components/shared/Sidebar";
import TopNavbar from "../components/shared/TopNavbar";
import CommandPaletteModal from "../components/shared/CommandPaletteModal";
import SupportModal from "../components/shared/SupportModal";
import LockStockDrawer from "../components/shared/LockStockDrawer";
import { useLayoutStore } from "../stores/useLayoutStore";

export default function DashboardLayout() {
  const { supportModalOpen, setSupportModalOpen } = useLayoutStore();

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopNavbar />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7">
          <div className="w-full mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>

      <CommandPaletteModal />
      <LockStockDrawer />
      <SupportModal
        open={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
      />
    </div>
  );
}
