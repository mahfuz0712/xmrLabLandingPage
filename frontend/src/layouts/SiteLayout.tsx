import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Outlet } from "react-router-dom";

export default function SiteLayout() {
  return (
    <>
      <Header />
      <div className="app-content">
        <Outlet />
      </div>
      <Footer />
    </>
  );
}
