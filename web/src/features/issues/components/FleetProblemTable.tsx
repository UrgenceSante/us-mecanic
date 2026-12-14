import { Link as MuiLink, Table, TableBody, TableCell, TableHead, TableRow } from "@mui/material";
import { Link } from "react-router";
import { dashboardOrigin } from "../types/problemOrigin";
import { formatDateOnly } from "../../vehicles/components/vehicleForm";
import { problemStatusLabels } from "../types/labels";
import type { FleetProblem } from "../types/problem";
import useBelow from "../../../shared/hooks/useBelow";
import BlockingLevelChip from "./BlockingLevelChip";
import FleetProblemCards from "./FleetProblemCards";

/** Les lignes sont affichées dans l'ordre renvoyé par l'API (du plus au moins bloquant) : aucun tri ici. */
export default function FleetProblemTable({ problems }: { problems: FleetProblem[] }) {
  const compact = useBelow("sm");
  if (compact) return <FleetProblemCards problems={problems} />;
  return (
    <Table size="small" aria-label="Problèmes du parc">
      <TableHead>
        <TableRow>
          <TableCell>Blocage</TableCell>
          <TableCell>Véhicule</TableCell>
          <TableCell>Date</TableCell>
          <TableCell>Description</TableCell>
          <TableCell>Statut</TableCell>
          <TableCell>Nature</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {problems.map(({ problem, vehicle, nature, blockingLevel }) => (
          <TableRow key={problem.id} hover>
            <TableCell>
              <BlockingLevelChip level={blockingLevel} />
            </TableCell>
            <TableCell>
              <MuiLink component={Link} to={`/vehicles/${vehicle.id}`}>
                {vehicle.licensePlate}
              </MuiLink>
            </TableCell>
            <TableCell>{formatDateOnly(problem.date)}</TableCell>
            <TableCell>
              <MuiLink component={Link} to={`/problems/${problem.id}`} state={{ origin: dashboardOrigin }}>
                {problem.description}
              </MuiLink>
            </TableCell>
            <TableCell>{problemStatusLabels[problem.status]}</TableCell>
            <TableCell>{nature?.name ?? "-"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
