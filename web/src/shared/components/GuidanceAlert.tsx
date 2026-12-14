import { Alert, AlertTitle, type AlertProps } from "@mui/material";
import type { ReactNode } from "react";

interface GuidanceAlertProps {
  severity: AlertProps["severity"];
  title: string;
  children?: ReactNode;
}

/** Message d'état avec titre et marche à suivre (navigateur non compatible, autorisation refusée…). */
export default function GuidanceAlert({
  severity,
  title,
  children,
}: GuidanceAlertProps) {
  return (
    <Alert severity={severity}>
      <AlertTitle>{title}</AlertTitle>
      {children}
    </Alert>
  );
}
