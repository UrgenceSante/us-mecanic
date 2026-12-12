import BlockIcon from "@mui/icons-material/Block";
import EditIcon from "@mui/icons-material/Edit";
import { IconButton, Paper, Table, TableBody, TableCell, TableHead, TableRow, Tooltip } from "@mui/material";
import ActiveStatusChip from "./ActiveStatusChip";
import ReactivateButton from "./ReactivateButton";

export interface AdminItem {
  id: string;
  name: string;
  isActive: boolean;
}

interface AdminItemsTableProps<T extends AdminItem> {
  items: T[];
  feminine?: boolean;
  /** Texte de la liste vide. */
  empty: string;
  onRename: (item: T) => void;
  onDeactivate: (item: T) => void;
  onReactivate: (item: T) => void;
}

/** Tableau Nom / Statut / Actions d'un référentiel ; « Désactiver » ou « Réactiver » selon l'état de la ligne. */
export default function AdminItemsTable<T extends AdminItem>(props: AdminItemsTableProps<T>) {
  const { items, feminine, empty, onRename, onDeactivate, onReactivate } = props;
  return (
    <Paper>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Nom</TableCell>
            <TableCell>Statut</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.name}</TableCell>
              <TableCell>
                <ActiveStatusChip isActive={item.isActive} feminine={feminine} />
              </TableCell>
              <TableCell align="right">
                <Tooltip title="Renommer">
                  <IconButton aria-label={`Renommer ${item.name}`} onClick={() => onRename(item)}>
                    <EditIcon />
                  </IconButton>
                </Tooltip>
                {item.isActive ? (
                  <Tooltip title="Désactiver">
                    <IconButton aria-label={`Désactiver ${item.name}`} onClick={() => onDeactivate(item)}>
                      <BlockIcon />
                    </IconButton>
                  </Tooltip>
                ) : (
                  <ReactivateButton name={item.name} onClick={() => onReactivate(item)} />
                )}
              </TableCell>
            </TableRow>
          ))}
          {items.length === 0 && (
            <TableRow>
              <TableCell colSpan={3}>{empty}</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Paper>
  );
}
