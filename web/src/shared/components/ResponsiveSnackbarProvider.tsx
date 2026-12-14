import { useMediaQuery, useTheme } from "@mui/material";
import { SnackbarProvider } from "notistack";
import type { ReactNode } from "react";
import AccessibleSnackbar from "./AccessibleSnackbar";

/** Messages ancrés en haut sur mobile (en bas, ils masqueraient les boutons des dialogues plein écran). */
export default function ResponsiveSnackbarProvider({ children }: { children: ReactNode }) {
  const mobile = useMediaQuery(useTheme().breakpoints.down("sm"));
  return (
    <SnackbarProvider
      maxSnack={1}
      anchorOrigin={{ vertical: mobile ? "top" : "bottom", horizontal: "center" }}
      Components={{
        default: AccessibleSnackbar,
        success: AccessibleSnackbar,
        info: AccessibleSnackbar,
        warning: AccessibleSnackbar,
        error: AccessibleSnackbar,
      }}
    >
      {children}
    </SnackbarProvider>
  );
}
