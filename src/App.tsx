import { Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "./components/MainLayout";
import Login from "./pages/Login";
import Shifts from "./pages/Shifts";
import FollowUps from "./pages/FollowUps";
import SessionWatcher from "./components/SessionWatcher";
import Dashboard from "./pages/Dashboard";
import { ToastContainer } from "react-toastify";
import Settings from "./pages/Settings";
import Plans from "./pages/Plans";
import Trainee from "./pages/Trainee";
import Payments from "./pages/Payments";
import TraineeData from "./pages/TraineeData";
import Attendance from "./pages/Attendance";
import TraineeDetails from "./pages/TraineeDetails";
import Staff from "./pages/Staff";
import ProtectedRoute from "./components/ProtectedRoutes";
import MyProfile from "./pages/Profile";
import ParentPortal from "./pages/Parent";
import { getRawRole, roleHomePath } from "./utils/Auth";
import Reports from "./pages/Reports";
import ChangePassword from "./components/ChangePssword";
import Captain from "./pages/Captain";
import CaptainTraineePlan from "./pages/CaptainTraineePlan";
import ModuleGate from "./components/ModuleGate";
import NoAccess from "./components/NoAccess";
import { NO_ACCESS_PATH } from "./utils/Auth";
import TemplatesPage from "./pages/TemplatesPage";
import ExerciseLibrary from "./pages/ExerciseLibrary";
import ChooseCaptainPage from "./pages/ChooseCaptainPage";
import Expenses from "./pages/Expenses";
import Renewals from "./pages/Renewals";
import PublicGym from "./pages/PublicGym";
import ChatInbox from "./pages/ChatInbox";
import Machines from "./pages/Machines";
import SalaryManagement from "./pages/Salaries";
import Products from "./pages/Products";
const Fallback = () => {
  const role = getRawRole();
  return <Navigate to={role ? roleHomePath(role) : "/"} replace />;
};
function App() {
  return (
    <>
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
                <ModuleGate module="Payments">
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
                <ModuleGate module="StaffPermissions">
                  <SalaryManagement />
                </ModuleGate>
              }
            />
            <Route
              path="/products"
              element={
                <ModuleGate module="StaffPermissions">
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
                <ModuleGate module="StaffPermissions">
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
                <ModuleGate module="Trainees">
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
      <ToastContainer />
      <SessionWatcher />
    </>
  );
}

export default App;
