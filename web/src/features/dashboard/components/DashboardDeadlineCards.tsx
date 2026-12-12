import { Button, Link as MuiLink, Stack, Typography } from "@mui/material";
import { Link } from "react-router";
import ListCard from "../../../shared/components/ListCard";
import DeadlineGapText from "../../vehicle-deadlines/components/DeadlineGapText";
import DeadlineStatusChip from "../../vehicle-deadlines/components/DeadlineStatusChip";
import { formatDateOnly } from "../../vehicles/components/vehicleForm";
import { formatKm, internalNumberSuffix } from "../types/format";
import type { DashboardDeadline } from "../types/dashboard";

interface Props {
  deadlines: DashboardDeadline[];
  label: string;
  onComplete: (deadline: DashboardDeadline) => void;
}

/** Rendu mobile : une échéance par carte. */
export default function DashboardDeadlineCards({ deadlines, label, onComplete }: Props) {
  return (
    <Stack gap={1} role="list" aria-label={`Échéances ${label.toLowerCase()}`}>
      {deadlines.map((d) => (
        <ListCard key={d.id}>
          <Stack gap={0.5}>
            <Typography sx={{ overflowWrap: "anywhere" }}>
              <MuiLink component={Link} to={`/vehicles/${d.vehicle.id}`} fontWeight="bold">
                {d.vehicle.licensePlate}
              </MuiLink>
              {internalNumberSuffix(d.vehicle)} · {d.deadlineType.name}
            </Typography>
            <Stack direction="row" gap={1} flexWrap="wrap">
              <DeadlineStatusChip status={d.status} isClosed={false} />
              <DeadlineGapText dueDate={d.dueDate} dueKm={d.dueKm} currentKm={d.currentKm} status={d.status} />
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {[d.dueDate ? formatDateOnly(d.dueDate) : null, d.dueKm === null ? null : formatKm(d.dueKm)].filter(Boolean).join(" · ")} (actuel : {formatKm(d.currentKm)})
            </Typography>
            <Button
              fullWidth
              variant="outlined"
              aria-label={`Marquer réalisée : ${d.deadlineType.name} ${d.vehicle.licensePlate}`}
              onClick={() => onComplete(d)}
            >
              Marquer réalisée
            </Button>
          </Stack>
        </ListCard>
      ))}
    </Stack>
  );
}
