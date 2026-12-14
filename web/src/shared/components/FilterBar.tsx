import FilterListIcon from "@mui/icons-material/FilterList";
import { Box, Button, Collapse, Stack } from "@mui/material";
import { useId, useState, type ReactNode } from "react";
import useBelow from "../hooks/useBelow";

interface FilterBarProps {
  /** Nombre de filtres actifs, affiché dans le bouton mobile « Filtres (n) ». */
  activeCount: number;
  /** Champ toujours visible, y compris en mobile (ex. recherche). */
  primary?: ReactNode;
  /** Filtres repliables en mobile, sur deux colonnes une fois dépliés. */
  children: ReactNode;
}

/** Barre de filtres : à la suite avec retour à la ligne dès `sm`, repliée sous un bouton « Filtres (n) » en dessous. */
export default function FilterBar({ activeCount, primary, children }: FilterBarProps) {
  const mobile = useBelow("sm");
  const [open, setOpen] = useState(false);
  const panelId = useId();

  if (!mobile) {
    return (
      <Stack direction="row" gap={2} flexWrap="wrap" alignItems="flex-start">
        {primary}
        {children}
      </Stack>
    );
  }

  return (
    <Stack gap={1}>
      {primary}
      <Button
        variant="outlined"
        startIcon={<FilterListIcon />}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        sx={{ alignSelf: "flex-start" }}
      >
        Filtres ({activeCount})
      </Button>
      <Collapse in={open} id={panelId}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 2,
            alignItems: "start",
            pt: 1,
            "& .MuiFormControl-root": { minWidth: 0, width: "100%" },
          }}
        >
          {children}
        </Box>
      </Collapse>
    </Stack>
  );
}
