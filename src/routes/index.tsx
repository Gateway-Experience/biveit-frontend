import { useEffect } from 'react';
import { Navigate, Routes, Route } from 'react-router';

import AdminRoute from 'src/components/common/AdminRoute';
import ProtectedRoute from 'src/components/common/ProtectedRoute';
import AdminLayout from 'src/components/layouts/AdminLayout';
import DefaultLayout from 'src/components/layouts/DefaultLayout';
import PublicLayout from 'src/components/layouts/PublicLayout';
import ProjectList from 'src/components/pages/projects/ProjectList';
import ProjectDetail from 'src/components/pages/projects/ProjectDetail';
import ProjectArchive from 'src/components/pages/projects/ProjectArchive';
import ProjectTrash from 'src/components/pages/projects/ProjectTrash';
import UserProfile from 'src/components/pages/UserProfile';
import Login from 'src/components/pages/auth/Login';
import Register from 'src/components/pages/auth/Register';
import ForgotPassword from 'src/components/pages/auth/ForgotPassword';
import ResetPassword from 'src/components/pages/auth/ResetPassword';
import PrivacyPolicy from 'src/components/pages/PrivacyPolicy';
import TermsOfService from 'src/components/pages/TermsOfService';
import CookiePolicy from 'src/components/pages/CookiePolicy';
import { POLICIES } from 'src/components/pages/policies/policies';
import PolicyPage from 'src/components/pages/policies/PolicyPage';
import Orders from 'src/components/pages/Orders';
import Pricing from 'src/components/pages/Pricing';
import ContactUs from 'src/components/pages/ContactUs';
import { ARE_POLICIES_SHOWN, PATHS } from 'src/utils/constants';
import ShowCase from 'src/components/pages/ShowCase';
import AdminDashboard from 'src/components/pages/admin/AdminDashboard';
import AdminProjectDetail from 'src/components/pages/admin/AdminProjectDetail';
import AdminDomainTest from 'src/components/pages/admin/AdminDomainTest';
import AdminAiUsage from 'src/components/pages/admin/AdminAiUsage';
import AdminUsers from 'src/components/pages/admin/AdminUsers';
import AdminSupport from 'src/components/pages/admin/AdminSupport';
import AdminFeatures from 'src/components/pages/admin/AdminFeatures';
import AdminConversation from 'src/components/pages/admin/AdminConversation';
import { useStore } from 'src/state-store';
import { isSignedInUser } from 'src/services/user';
import { withArrivalSource } from 'src/services/arrivalSource';
import { withThemeChoice } from 'src/services/theme';

// Use ProtectedRoute for routes that are for logged in users only.
// Unauthorized users going there will be redirected to the login page.

// The public landing page lives in its own static site (the biveit-landing repo), set by VITE_LANDING_URL.
const _LANDING_URL = import.meta.env.VITE_LANDING_URL;

// Leaving the app for the landing site. `replace`, so Back from the landing page doesn't bounce off `/`
// straight back to it. Where the visitor came from goes along (services/arrivalSource), or a link to the bare app
// domain would sign up as "came from app.biveit.com".
function RedirectToLanding() {
  useEffect(() => {
    window.location.replace(withThemeChoice(withArrivalSource(_LANDING_URL)));
  }, []);
  return null;
}

// `/`: signed-in users go straight to their projects (so the logo, Home and post-login redirects to "/" still
// land them in the app); everyone else goes to the landing site. Without a landing URL configured (it's
// optional), they get Log in instead.
function HomeRoute() {
  const user = useStore(state => state.user);
  if (isSignedInUser(user)) {
    return <Navigate to={PATHS.projects} replace />;
  }
  return _LANDING_URL ? <RedirectToLanding /> : <Navigate to={PATHS.login} replace />;
}

// Pages anyone can open (pricing, policies, contact us): inside the app with its sidebar when signed in, and with the
// landing page's top bar and footer otherwise, since that's where visitors come to them from.
function OpenPageLayout() {
  const user = useStore(state => state.user);
  return isSignedInUser(user) ? <DefaultLayout /> : <PublicLayout />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path='/' element={<HomeRoute />} />
      <Route element={<DefaultLayout />}>
        <Route path={PATHS.projects} element={<ProtectedRoute><ProjectList /></ProtectedRoute>} />
        <Route path={PATHS.trash} element={<ProtectedRoute><ProjectTrash /></ProtectedRoute>} />
        <Route path={PATHS.archived} element={<ProtectedRoute><ProjectArchive /></ProtectedRoute>} />
        <Route path={PATHS.userProfile} element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
        <Route path={PATHS.orders} element={<ProtectedRoute><Orders /></ProtectedRoute>} />
        <Route path='/showcase' element={<ShowCase />} />
      </Route>
      {/* The admin pages have their own frame and sidebar (AdminLayout), not the app's. */}
      <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
        <Route path={PATHS.admin} element={<AdminDashboard />} />
        <Route path={`${PATHS.admin}/projects/:projectId`} element={<AdminProjectDetail />} />
        <Route path={`${PATHS.admin}/projects/:projectId/conversations/:conversationId`} element={<AdminConversation />} />
        <Route path={PATHS.adminDomainTest} element={<AdminDomainTest />} />
        <Route path={PATHS.adminAiUsage} element={<AdminAiUsage />} />
        <Route path={PATHS.adminUsers} element={<AdminUsers />} />
        <Route path={PATHS.adminSupport} element={<AdminSupport />} />
        <Route path={PATHS.adminFeatures} element={<AdminFeatures />} />
      </Route>
      <Route element={<OpenPageLayout />}>
        <Route path={PATHS.termsOfService} element={<TermsOfService />} />
        <Route path={PATHS.privacyPolicy} element={<PrivacyPolicy />} />
        <Route path={PATHS.cookiePolicy} element={<CookiePolicy />} />
        {ARE_POLICIES_SHOWN && POLICIES.map(policy => (
          <Route key={policy.id} path={policy.path} element={<PolicyPage policy={policy} />} />
        ))}
        <Route path={PATHS.pricing} element={<Pricing />} />
        <Route path={PATHS.contact} element={<ContactUs />} />
      </Route>
      <Route element={<DefaultLayout isWorkspace />}>
        <Route path={`${PATHS.projects}/:projectId`} element={<ProtectedRoute><ProjectDetail /></ProtectedRoute>} />
      </Route>
      <Route path={PATHS.login} element={<Login />} />
      <Route path={PATHS.register} element={<Register />} />
      <Route path={PATHS.forgotPassword} element={<ForgotPassword />} />
      <Route path={PATHS.resetPassword} element={<ResetPassword />} />
    </Routes>
  );
}

const routes = <AppRoutes />;

export default routes;
