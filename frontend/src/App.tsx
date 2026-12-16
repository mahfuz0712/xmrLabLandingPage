import { Route, Routes } from "react-router-dom";
import { RequireAdmin, RequireAuth } from "@/components/RequireAuth";
import SiteLayout from "@/components/SiteLayout";
import Account from "@/pages/Account";
import Admin from "@/pages/Admin";
import Devices from "@/pages/Devices";
import Docs from "@/pages/Docs";
import ForgotPassword from "@/pages/ForgotPassword";
import GoogleAuthCallback from "@/pages/GoogleAuthCallback";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import NotFound from "@/pages/NotFound";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import ResetPassword from "@/pages/ResetPassword";
import Sessions from "@/pages/Sessions";
import SignUp from "@/pages/SignUp";
import TermsConditions from "@/pages/TermsConditions";
import TwoFactorVerify from "@/pages/TwoFactorVerify";
import VerifyEmail from "@/pages/VerifyEmail";

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-conditions" element={<TermsConditions />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/auth/callback" element={<GoogleAuthCallback />} />
        <Route path="/auth/2fa" element={<TwoFactorVerify />} />
        <Route
          path="/account"
          element={
            <RequireAuth>
              <Account />
            </RequireAuth>
          }
        />
        <Route
          path="/sessions"
          element={
            <RequireAuth>
              <Sessions />
            </RequireAuth>
          }
        />
        <Route
          path="/devices"
          element={
            <RequireAuth>
              <Devices />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <Admin />
            </RequireAdmin>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
