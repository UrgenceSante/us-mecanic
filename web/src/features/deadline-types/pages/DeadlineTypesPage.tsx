import PageTitle from "../../../shared/components/PageTitle";
import ActiveStatusChip from "../../../shared/components/ActiveStatusChip";
import {
  Alert,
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
import AddIcon from "@mui/icons-material/Add";
import BlockIcon from "@mui/icons-material/Block";
import EditIcon from "@mui/icons-material/Edit";
import PlaylistAddIcon from "@mui/icons-material/PlaylistAdd";
import { useState } from "react";
import DeactivateDialog from "../../../shared/components/DeactivateDialog";
import ReactivateButton from "../../../shared/components/ReactivateButton";
import ReactivateDeadlineTypeDialog from "../components/ReactivateDeadlineTypeDialog";
import useDeadlineTypeReactivation from "../hooks/useDeadlineTypeReactivation";
import useBelow from "../../../shared/hooks/useBelow";
import ErrorHandler from "../../../components/Utils/Error/ErrorHandler";
import useNotifSnack from "../../../hooks/useNotifSnack";
import {
  useCreateDeadlineType,
  useDeactivateDeadlineType,
  useDeadlineTypes,
  useUpdateDeadlineType,
} from "../api/deadlineTypeQueries";
import { deadlineTypeErrorMessage } from "../api/deadlineTypeErrors";
import DeadlineTypeCards from "../components/DeadlineTypeCards";
import AssignDeadlineTypeDialog from "../components/AssignDeadlineTypeDialog";
import DeadlineThresholdsSection from "../components/DeadlineThresholdsSection";
import DeadlineTypeDialog from "../components/DeadlineTypeDialog";
import type { DeadlineType, DeadlineTypeInput } from "../types/deadlineType";
import { formatPeriodicity, formatThresholds } from "../types/format";

/** `null` : création ; un type : modification ; `undefined` : dialogue fermé. */
type Editing = DeadlineType | null | undefined;

export default function DeadlineTypesPage() {
  const { notifySuccess, notifyError } = useNotifSnack();
  const compact = useBelow("sm");
  const [editing, setEditing] = useState<Editing>(undefined);
  const [toDeactivate, setToDeactivate] = useState<DeadlineType | undefined>(undefined);
  const reactivation = useDeadlineTypeReactivation();

  const types = useDeadlineTypes(true);
  const create = useCreateDeadlineType();
  const update = useUpdateDeadlineType();
  const deactivate = useDeactivateDeadlineType();

  const [assigning, setAssigning] = useState<DeadlineType | undefined>(undefined);

  const mutation = editing ? update : create;

  const closeDialog = () => {
    setEditing(undefined);
    create.reset();
    update.reset();
  };

  const handleSubmit = (input: DeadlineTypeInput) => {
    const onSuccess = () => {
      notifySuccess(editing ? "Type d'échéance modifié" : "Type d'échéance ajouté");
      closeDialog();
    };
    if (editing) update.mutate({ id: editing.id, input }, { onSuccess });
    else {
      // À la création d'un type périodique, on propose de l'ajouter aux véhicules.
      create.mutate(input, {
        onSuccess: (created) => {
          onSuccess();
          if (!created.isOneOff) setAssigning(created);
        },
      });
    }
  };

  const handleDeactivate = (type: DeadlineType) =>
    deactivate.mutate(type.id, {
      onSuccess: () => notifySuccess(`Type « ${type.name} » désactivé`),
      onError: (error) => notifyError(deadlineTypeErrorMessage(error)),
      onSettled: () => setToDeactivate(undefined),
    });

  return (
    <Stack gap={2} marginY={2}>
      <Stack direction="row" alignItems="center" gap={1}>
        <PageTitle flexGrow={1}>Types d'échéance</PageTitle>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing(null)}>
          Ajouter
        </Button>
      </Stack>
      <Alert severity="info">
        Un type désactivé n'est plus proposé mais reste affiché sur les échéances existantes. Sans périodicité, un type
        est ponctuel.
      </Alert>

      {types.isError ? (
        <ErrorHandler error={types.error} />
      ) : compact ? (
        <Paper>
          <DeadlineTypeCards
            types={types.data ?? []}
            deactivating={deactivate.isPending}
            onEdit={setEditing}
            onAssign={setAssigning}
            onDeactivate={setToDeactivate}
            reactivating={reactivation.pending}
            onReactivate={reactivation.request}
          />
        </Paper>
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Nom</TableCell>
                <TableCell>Périodicité</TableCell>
                <TableCell>Seuils « proche »</TableCell>
                <TableCell>Statut</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(types.data ?? []).map((type) => (
                <TableRow key={type.id}>
                  <TableCell>{type.name}</TableCell>
                  <TableCell>{formatPeriodicity(type)}</TableCell>
                  <TableCell>{formatThresholds(type)}</TableCell>
                  <TableCell>
                    <ActiveStatusChip isActive={type.isActive} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Modifier">
                      <IconButton aria-label={`Modifier ${type.name}`} onClick={() => setEditing(type)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    {type.isActive && !type.isOneOff && (
                      <Tooltip title="Ajouter à des véhicules">
                        <IconButton
                          aria-label={`Ajouter ${type.name} à des véhicules`}
                          onClick={() => setAssigning(type)}
                        >
                          <PlaylistAddIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    {type.isActive && (
                      <Tooltip title="Désactiver">
                        <IconButton
                          aria-label={`Désactiver ${type.name}`}
                          disabled={deactivate.isPending}
                          onClick={() => setToDeactivate(type)}
                        >
                          <BlockIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    {!type.isActive && <ReactivateButton name={type.name} disabled={reactivation.pending} onClick={() => reactivation.request(type)} />}
                  </TableCell>
                </TableRow>
              ))}
              {types.data?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5}>Aucun type d'échéance.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}

      <DeadlineThresholdsSection />

      {assigning && <AssignDeadlineTypeDialog type={assigning} onClose={() => setAssigning(undefined)} />}

      {editing !== undefined && (
        <DeadlineTypeDialog
          type={editing ?? undefined}
          submitting={mutation.isPending}
          error={mutation.isError ? deadlineTypeErrorMessage(mutation.error) : null}
          onSubmit={handleSubmit}
          onClose={closeDialog}
        />
      )}
      {toDeactivate && (
        <DeactivateDialog
          definite={"le type d'échéance"}
          detail="mais restera affiché sur les échéances existantes"
          name={toDeactivate.name}
          submitting={deactivate.isPending}
          onConfirm={() => handleDeactivate(toDeactivate)}
          onClose={() => setToDeactivate(undefined)}
        />
      )}
      <ReactivateDeadlineTypeDialog reactivation={reactivation} />
    </Stack>
  );
}
