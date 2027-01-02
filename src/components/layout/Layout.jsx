import { Outlet } from "react-router-dom";
import ToastViewport from "../common/ToastViewport";
import { useNotificationSse } from "../../features/notification/useNotificationSse";
import AppHeader from "./AppHeader";

export default function Layout({ header = <AppHeader />, children = <Outlet /> }) {
  useNotificationSse();

  return (
    <div className="min-h-screen bg-white text-ink">
      {header}
      <ToastViewport />
      <main className="mx-auto w-full max-w-[1240px] px-4 pt-6 pb-24 md:px-6 md:pt-8">
        {children}
      </main>
    </div>
  );
}
