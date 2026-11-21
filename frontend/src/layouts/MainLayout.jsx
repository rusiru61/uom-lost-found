import { Outlet } from "react-router-dom";

import Navbar from "../components/Navbar";

function MainLayout() {
  return (
    <>
      <Navbar />

      <div className="max-w-6xl mx-auto px-5 py-6">
        <Outlet />
      </div>
    </>
  );
}

export default MainLayout;