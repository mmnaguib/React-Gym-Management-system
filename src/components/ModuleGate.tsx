import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { hasAccess, staffHomePath } from "../utils/Auth";

interface Props {
  module: string;
  children: ReactNode;
}

const ModuleGate = ({ module, children }: Props) => {
  if (!hasAccess(module)) {
    return <Navigate to={staffHomePath()} replace />;
  }
  return <>{children}</>;
};

export default ModuleGate;
