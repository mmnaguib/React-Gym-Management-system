import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "./components/MainLayout";
import Login from "./pages/Login";
import SessionWatcher from "./components/SessionWatcher";
import ArabicDigits from "./components/ArabicDigits";
import { ToastContainer } from "react-toastify";
import ProtectedRoute from "./components/ProtectedRoutes";
import { getRawRole, roleHomePath } from "./utils/Auth";
import ModuleGate from "./components/ModuleGate";
import NoAccess from "./components/NoAccess";
import { NO_ACCESS_PATH } from "./utils/Auth";
// كل صفحة بتتحمّل لما تتفتح بس (بدل ما السيستم كله يتحمّل مرة واحدة أول ما الموقع يفتح)
const Shifts = lazy(() => import("./pages/Shifts"));
const FollowUps = lazy(() => import("./pages/FollowUps"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Settings = lazy(() => import("./pages/Settings"));
const Plans = lazy(() => import("./pages/Plans"));
const Trainee = lazy(() => import("./pages/Trainee"));
const Payments = lazy(() => import("./pages/Payments"));
const TraineeData = lazy(() => import("./pages/TraineeData"));
const Attendance = lazy(() => import("./pages/Attendance"));
const TraineeDetails = lazy(() => import("./pages/TraineeDetails"));
const Staff = lazy(() => import("./pages/Staff"));
const MyProfile = lazy(() => import("./pages/Profile"));
const ParentPortal = lazy(() => import("./pages/Parent"));
const Reports = lazy(() => import("./pages/Reports"));
const ChangePassword = lazy(() => import("./components/ChangePssword"));
const Captain = lazy(() => import("./pages/Captain"));
const CaptainTraineePlan = lazy(() => import("./pages/CaptainTraineePlan"));
const TemplatesPage = lazy(() => import("./pages/TemplatesPage"));
const ExerciseLibrary = lazy(() => import("./pages/ExerciseLibrary"));
const ChooseCaptainPage = lazy(() => import("./pages/ChooseCaptainPage"));
const Expenses = lazy(() => import("./pages/Expenses"));
const Renewals = lazy(() => import("./pages/Renewals"));
const PublicGym = lazy(() => import("./pages/PublicGym"));
const ChatInbox = lazy(() => import("./pages/ChatInbox"));
const Machines = lazy(() => import("./pages/Machines"));
const SalaryManagement = lazy(() => import("./pages/Salaries"));
const Products = lazy(() => import("./pages/Products"));
const Offers = lazy(() => import("./pages/Offers"));
const AuditLog = lazy(() => import("./pages/AuditLog"));
const Leads = lazy(() => import("./pages/Leads"));

const PageLoader = () => (
  <div style={{ padding: 48, textAlign: "center", color: "var(--muted)" }}>جاري التحميل...</div>
);

const Fallback = () => {
  const role = getRawRole();
  return <Navigate to={role ? roleHomePath(role) : "/"} replace />;
};
function App() {
  return (
    <>
      <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/gym" element={<PublicGym />} />
        <Route
          element={
            <ProtectedRoute allowedRoles={["staff", "trainee", "parent"]} />
          }
        >
          <Route path="/change-password" element={<ChangePassword />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={["staff"]} />}>
          <Route element={<MainLayout />}>
            <Route path="chat" element={<ChatInbox />} />{" "}
            <Route
              path="/dashboard"
              element={
                <ModuleGate module="Dashboard">
                  <Dashboard />
                </ModuleGate>
              }
            />
            <Route
              path="/settings"
              element={
                <ModuleGate module="Settings">
                  <Settings />
                </ModuleGate>
              }
            />
            <Route
              path="/plans"
              element={
                <ModuleGate module="Plans">
                  <Plans />
                </ModuleGate>
              }
            />
            <Route
              path="/trainees/new"
              element={
                <ModuleGate module="NewTrainee">
                  <Trainee />
                </ModuleGate>
              }
            />
            <Route
              path="/trainees"
              element={
                <ModuleGate module="Trainees">
                  <TraineeData />
                </ModuleGate>
              }
            />
            <Route
              path="/trainees/:id"
              element={
                <ModuleGate module="Trainees">
                  <TraineeDetails />
                </ModuleGate>
              }
            />
            <Route
              path="/payments"
              element={
                <ModuleGate module="Payments">
                  <Payments />
                </ModuleGate>
              }
            />
            <Route
              path="/shifts"
              element={
                <ModuleGate module="Shifts">
                  <Shifts />
                </ModuleGate>
              }
            />
            <Route
              path="/attendance"
              element={
                <ModuleGate module="Attendance">
                  <Attendance />
                </ModuleGate>
              }
            />
            <Route
              path="/staff"
              element={
                <ModuleGate module="StaffPermissions">
                  <Staff />
                </ModuleGate>
              }
            />
            <Route
              path="/salaries"
              element={
                <ModuleGate module="Salaries">
                  <SalaryManagement />
                </ModuleGate>
              }
            />
            <Route
              path="/products"
              element={
                <ModuleGate module="Products">
                  <Products />
                </ModuleGate>
              }
            />
            <Route
              path="/reports"
              element={
                <ModuleGate module="Reports">
                  <Reports />
                </ModuleGate>
              }
            />
            <Route
              path="/machines"
              element={
                <ModuleGate module="Machines">
                  <Machines />
                </ModuleGate>
              }
            />
            <Route
              path="/captain"
              element={
                <ModuleGate module="TrainingPlans">
                  <Captain />
                </ModuleGate>
              }
            />
            <Route
              path="/captain/trainees/:id"
              element={
                <ModuleGate module="TrainingPlans">
                  <CaptainTraineePlan />
                </ModuleGate>
              }
            />
            <Route
              path="/captain/templates"
              element={
                <ModuleGate module="TrainingPlans">
                  <TemplatesPage />
                </ModuleGate>
              }
            />
            <Route
              path="/captain/exercises"
              element={
                <ModuleGate module="ExerciseLibrary">
                  <ExerciseLibrary />
                </ModuleGate>
              }
            />
            <Route
              path="/expenses"
              element={
                <ModuleGate module="Expenses">
                  <Expenses />
                </ModuleGate>
              }
            />
            <Route
              path="/follow-ups"
              element={
                <ModuleGate module="FollowUps">
                  <FollowUps />
                </ModuleGate>
              }
            />
            <Route
              path="/renewals"
              element={
                <ModuleGate module="Plans">
                  <Renewals />
                </ModuleGate>
              }
            />
            <Route
              path="/offers"
              element={
                <ModuleGate module="Offers">
                  <Offers />
                </ModuleGate>
              }
            />
            <Route
              path="/leads"
              element={
                <ModuleGate module="Leads">
                  <Leads />
                </ModuleGate>
              }
            />
            <Route
              path="/audit-log"
              element={
                <ModuleGate module="AuditLog">
                  <AuditLog />
                </ModuleGate>
              }
            />
            <Route path={NO_ACCESS_PATH} element={<NoAccess />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute allowedRoles={["trainee"]} />}>
          <Route path="/me" element={<MyProfile />} />
          <Route path="/me/choose-captain" element={<ChooseCaptainPage />} />
        </Route>
        {/* بوابة ولي الأمر */}
        <Route element={<ProtectedRoute allowedRoles={["parent"]} />}>
          <Route path="/parent" element={<ParentPortal />} />
        </Route>
        <Route path="*" element={<Fallback />} />{" "}
      </Routes>
      </Suspense>
      <ToastContainer />
      <SessionWatcher />
      <ArabicDigits />
    </>
  );
}

export default App;
