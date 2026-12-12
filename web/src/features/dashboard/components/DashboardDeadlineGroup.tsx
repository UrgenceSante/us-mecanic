import { Stack, Typography } from "@mui/material";
import type { DashboardDeadline } from "../types/dashboard";
import DashboardDeadlineTable from "./DashboardDeadlineTable";

interface Props {
  title: string;
  deadlines: DashboardDeadline[];
  onComplete: (deadline: DashboardDeadline) => void;
}

/** Un groupe d'échéances (« Dépassées » ou « Proches ») : titre h2 avec compteur, puis la liste. Rien si le groupe est vide. */
export default function DashboardDeadlineGroup({ title, deadlines, onComplete }: Props) {
  if (deadlines.length === 0) return null;
  return (
    <Stack component="section" gap={1}>
      <Typography variant="h6" component="h2">
        {title} ({deadlines.length})
      </Typography>
      <DashboardDeadlineTable deadlines={deadlines} label={title} onComplete={onComplete} />
    </Stack>
  );
}
