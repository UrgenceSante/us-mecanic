import { Box } from "@mui/material";
import type { ReactNode } from "react";
import { tabId, tabPanelId } from "./tabIds";

interface TabPanelProps {
  idPrefix: string;
  value: string;
  /** Valeur de l'onglet actif : le panneau n'est rendu que s'il correspond. */
  current: string;
  children: ReactNode;
}

/** Panneau d'onglet conforme au motif ARIA « tabs » : `role=tabpanel` relié à son onglet par `aria-labelledby`. */
export default function TabPanel({ idPrefix, value, current, children }: TabPanelProps) {
  return (
    <Box role="tabpanel" id={tabPanelId(idPrefix, value)} aria-labelledby={tabId(idPrefix, value)} hidden={value !== current}>
      {value === current && children}
    </Box>
  );
}
