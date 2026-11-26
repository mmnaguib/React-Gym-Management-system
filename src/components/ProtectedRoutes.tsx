import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  AppRole,
  getMustChangePassword,
  getRawRole,
  roleHomePath,
} from "../utils/Auth";

interface Props {
  allowedRoles: AppRole[];
}
const ProtectedRoute = ({ allowedRoles }: Props) => {
  const role = getRawRole();
  const location = useLocation();

  if (!role) return <Navigate to="/" replace />;
  if (!allowedRoles.includes(role))
    return <Navigate to={roleHomePath(role)} replace />;

  if (getMustChangePassword() && location.pathname !== "/change-password") {
    return <Navigate to="/change-password" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
