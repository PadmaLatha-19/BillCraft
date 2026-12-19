import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

function MainLayout() {
  const { pathname } = useLocation();
  const isSettingsRoute =
    pathname === "/settings" || pathname.startsWith("/settings/");

  return (
    <div className="app-layout">
      <Sidebar />

      <div className="main-content">
        {!isSettingsRoute && <Header />}

        {isSettingsRoute ? (
          <Outlet />
        ) : (
          <main className="page-content">
            <Outlet />
          </main>
        )}
      </div>
    </div>
  );
}

export default MainLayout;
