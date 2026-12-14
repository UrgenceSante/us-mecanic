import DeleteIcon from "@mui/icons-material/Delete";
import { IconButton, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography } from "@mui/material";
import ListCard from "../../../shared/components/ListCard";
import useBelow from "../../../shared/hooks/useBelow";
import type { PushSubscription } from "../types/pushSubscription";
import { deviceName, deviceSystem, filtersSummary, formatLastSuccess } from "./subscriptionFormat";
import { formatParisDate } from "../../../shared/format/formatParisDate";

interface Props {
  subscriptions: PushSubscription[];
  companyNames: Map<string, string>;
  empty: string;
  onDelete: (subscription: PushSubscription) => void;
}

const touchTarget = { width: 44, height: 44 };

function DeleteButton({ subscription, onDelete }: { subscription: PushSubscription; onDelete: Props["onDelete"] }) {
  return (
    <Tooltip title="Supprimer">
      <IconButton sx={touchTarget} aria-label={`Supprimer ${deviceName(subscription)}`} onClick={() => onDelete(subscription)}>
        <DeleteIcon />
      </IconButton>
    </Tooltip>
  );
}

/** Appareils abonnés : tableau sur grand écran, une carte par appareil sur mobile. */
export default function PushSubscriptionsTable({ subscriptions, companyNames, empty, onDelete }: Props) {
  const mobile = useBelow("sm");
  if (mobile) {
    if (subscriptions.length === 0) return <Typography>{empty}</Typography>;
    return (
      <Stack gap={1} role="list" aria-label="Appareils abonnés">
        {subscriptions.map((s) => (
          <ListCard key={s.id}>
            <Stack gap={0.5}>
              <Typography fontWeight="bold">{deviceName(s)}</Typography>
              <Typography variant="body2">{deviceSystem(s)}</Typography>
              <Typography variant="body2">
                Créé le {formatParisDate(s.createdAt)} — dernier envoi : {formatLastSuccess(s)}
              </Typography>
              <Typography variant="body2">{filtersSummary(s, companyNames)}</Typography>
              <Stack direction="row" justifyContent="flex-end">
                <DeleteButton subscription={s} onDelete={onDelete} />
              </Stack>
            </Stack>
          </ListCard>
        ))}
      </Stack>
    );
  }
  return (
    <Paper>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Appareil</TableCell>
            <TableCell>Navigateur</TableCell>
            <TableCell>Créé le</TableCell>
            <TableCell>Dernier envoi</TableCell>
            <TableCell>Filtres</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {subscriptions.map((s) => (
            <TableRow key={s.id}>
              <TableCell>{deviceName(s)}</TableCell>
              <TableCell>{deviceSystem(s)}</TableCell>
              <TableCell>{formatParisDate(s.createdAt)}</TableCell>
              <TableCell>{formatLastSuccess(s)}</TableCell>
              <TableCell>{filtersSummary(s, companyNames)}</TableCell>
              <TableCell align="right">
                <DeleteButton subscription={s} onDelete={onDelete} />
              </TableCell>
            </TableRow>
          ))}
          {subscriptions.length === 0 && (
            <TableRow>
              <TableCell colSpan={6}>{empty}</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Paper>
  );
}
