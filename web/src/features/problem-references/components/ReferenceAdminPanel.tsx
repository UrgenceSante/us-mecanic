import {
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
} from "@mui/material";
import ActiveStatusChip from "../../../shared/components/ActiveStatusChip";
import AddIcon from "@mui/icons-material/Add";
import BlockIcon from "@mui/icons-material/Block";
import EditIcon from "@mui/icons-material/Edit";
import { useState } from "react";
import DeactivateDialog from "../../../shared/components/DeactivateDialog";
import ReactivateButton from "../../../shared/components/ReactivateButton";
import ReactivateDialog from "../../../shared/components/ReactivateDialog";
import ErrorHandler from "../../../components/Utils/Error/ErrorHandler";
import useNotifSnack from "../../../hooks/useNotifSnack";
import {
  useCreateProblemReference,
  useDeactivateProblemReference,
  useReactivateProblemReference,
  useProblemReferences,
  useRenameProblemReference,
} from "../api/problemReferenceQueries";
import { problemReferenceErrorMessage } from "../api/problemReferenceErrors";
import type { ProblemReference, ProblemReferenceConfig } from "../types/problemReference";
import ReferenceNameDialog from "./ReferenceNameDialog";

/** `null` : création ; une valeur : renommage ; `undefined` : dialogue fermé. */
type Editing = ProblemReference | null | undefined;

export default function ReferenceAdminPanel({ config }: { config: ProblemReferenceConfig }) {
  const { kind } = config;
  const { notifySuccess, notifyError } = useNotifSnack();
  const [editing, setEditing] = useState<Editing>(undefined);
  const [toDeactivate, setToDeactivate] = useState<ProblemReference | undefined>(undefined);
  const [toReactivate, setToReactivate] = useState<ProblemReference | undefined>(undefined);

  const items = useProblemReferences(kind, true);
  const create = useCreateProblemReference(kind);
  const rename = useRenameProblemReference(kind);
  const deactivate = useDeactivateProblemReference(kind);
  const reactivate = useReactivateProblemReference(kind);

  const mutation = editing ? rename : create;

  const closeDialog = () => {
    setEditing(undefined);
    create.reset();
    rename.reset();
  };

  const handleSubmit = (name: string) => {
    const onSuccess = () => {
      notifySuccess(editing ? "Valeur renommée" : "Valeur ajoutée");
      closeDialog();
    };
    if (editing) rename.mutate({ id: editing.id, name }, { onSuccess });
    else create.mutate(name, { onSuccess });
  };

  const handleDeactivate = (item: ProblemReference) =>
    deactivate.mutate(item.id, {
      onSuccess: () => notifySuccess(`« ${item.name} » désactivé${config.feminine ? "e" : ""}`),
      onError: (error) => notifyError(problemReferenceErrorMessage(error, config)),
      onSettled: () => setToDeactivate(undefined),
    });

  const handleReactivate = (item: ProblemReference) =>
    reactivate.mutate(item.id, {
      onSuccess: () => notifySuccess(`« ${item.name} » réactivé${config.feminine ? "e" : ""}`),
      onError: (error) => notifyError(problemReferenceErrorMessage(error, config)),
      onSettled: () => setToReactivate(undefined),
    });

  return (
    <Stack gap={2}>
      <Stack direction="row" alignItems="center" gap={1}>
        <Box flexGrow={1} />
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing(null)}>
          Ajouter
        </Button>
      </Stack>

      {items.isError ? (
        <ErrorHandler error={items.error} />
      ) : (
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
              {(items.data ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>
                    <ActiveStatusChip isActive={item.isActive} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Renommer">
                      <IconButton aria-label={`Renommer ${item.name}`} onClick={() => setEditing(item)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    {item.isActive && (
                      <Tooltip title="Désactiver">
                        <IconButton
                          aria-label={`Désactiver ${item.name}`}
                          disabled={deactivate.isPending}
                          onClick={() => setToDeactivate(item)}
                        >
                          <BlockIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    {!item.isActive && (
                      <ReactivateButton name={item.name} disabled={reactivate.isPending} onClick={() => setToReactivate(item)} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {items.data?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3}>Aucune valeur.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}

      {editing !== undefined && (
        <ReferenceNameDialog
          singular={config.singular}
          feminine={config.feminine}
          definite={config.definite}
          initialName={editing?.name}
          submitting={mutation.isPending}
          error={mutation.isError ? problemReferenceErrorMessage(mutation.error, config) : null}
          onSubmit={handleSubmit}
          onClose={closeDialog}
        />
      )}
      {toDeactivate && (
        <DeactivateDialog
          definite={config.definite}
          feminine={config.feminine}
          name={toDeactivate.name}
          submitting={deactivate.isPending}
          onConfirm={() => handleDeactivate(toDeactivate)}
          onClose={() => setToDeactivate(undefined)}
        />
      )}
      {toReactivate && (
        <ReactivateDialog
          definite={config.definite}
          feminine={config.feminine}
          name={toReactivate.name}
          submitting={reactivate.isPending}
          onConfirm={() => handleReactivate(toReactivate)}
          onClose={() => setToReactivate(undefined)}
        />
      )}
    </Stack>
  );
}
