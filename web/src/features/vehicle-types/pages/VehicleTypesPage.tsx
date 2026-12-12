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
import { useState } from "react";
import DeactivateDialog from "../../../shared/components/DeactivateDialog";
import ReactivateButton from "../../../shared/components/ReactivateButton";
import ReactivateDialog from "../../../shared/components/ReactivateDialog";
import ErrorHandler from "../../../components/Utils/Error/ErrorHandler";
import useNotifSnack from "../../../hooks/useNotifSnack";
import {
  useCreateVehicleType,
  useDeactivateVehicleType,
  useReactivateVehicleType,
  useRenameVehicleType,
  useVehicleTypes,
} from "../api/vehicleTypeQueries";
import { vehicleTypeErrorMessage } from "../api/vehicleTypeErrors";
import VehicleTypeNameDialog from "../components/VehicleTypeNameDialog";
import type { VehicleType } from "../types/vehicleType";

/** `null` : création ; un type : renommage ; `undefined` : dialogue fermé. */
type Editing = VehicleType | null | undefined;

export default function VehicleTypesPage() {
  const { notifySuccess, notifyError } = useNotifSnack();
  const [editing, setEditing] = useState<Editing>(undefined);
  const [toDeactivate, setToDeactivate] = useState<VehicleType | undefined>(undefined);
  const [toReactivate, setToReactivate] = useState<VehicleType | undefined>(undefined);

  const types = useVehicleTypes(true);
  const create = useCreateVehicleType();
  const rename = useRenameVehicleType();
  const deactivate = useDeactivateVehicleType();
  const reactivate = useReactivateVehicleType();

  const mutation = editing ? rename : create;

  const closeDialog = () => {
    setEditing(undefined);
    create.reset();
    rename.reset();
  };

  const handleSubmit = (name: string) => {
    const onSuccess = () => {
      notifySuccess(editing ? "Type renommé" : "Type ajouté");
      closeDialog();
    };
    if (editing) rename.mutate({ id: editing.id, name }, { onSuccess });
    else create.mutate(name, { onSuccess });
  };

  const handleDeactivate = (type: VehicleType) =>
    deactivate.mutate(type.id, {
      onSuccess: () => notifySuccess(`Type « ${type.name} » désactivé`),
      onError: (error) => notifyError(vehicleTypeErrorMessage(error)),
      onSettled: () => setToDeactivate(undefined),
    });

  const handleReactivate = (type: VehicleType) =>
    reactivate.mutate(type.id, {
      onSuccess: () => notifySuccess(`Type « ${type.name} » réactivé`),
      onError: (error) => notifyError(vehicleTypeErrorMessage(error)),
      onSettled: () => setToReactivate(undefined),
    });

  return (
    <Stack gap={2} marginY={2}>
      <Stack direction="row" alignItems="center" gap={1}>
        <PageTitle flexGrow={1}>Types de véhicule</PageTitle>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing(null)}>
          Ajouter
        </Button>
      </Stack>
      <Alert severity="info">
        Un type désactivé n'est plus proposé pour de nouveaux véhicules mais reste affiché sur ceux qui l'ont déjà.
      </Alert>

      {types.isError ? (
        <ErrorHandler error={types.error} />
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
              {(types.data ?? []).map((type) => (
                <TableRow key={type.id}>
                  <TableCell>{type.name}</TableCell>
                  <TableCell>
                    <ActiveStatusChip isActive={type.isActive} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Renommer">
                      <IconButton aria-label={`Renommer ${type.name}`} onClick={() => setEditing(type)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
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
                    {!type.isActive && (
                      <ReactivateButton name={type.name} disabled={reactivate.isPending} onClick={() => setToReactivate(type)} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {types.data?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3}>Aucun type de véhicule.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}

      {editing !== undefined && (
        <VehicleTypeNameDialog
          initialName={editing?.name}
          submitting={mutation.isPending}
          error={mutation.isError ? vehicleTypeErrorMessage(mutation.error) : null}
          onSubmit={handleSubmit}
          onClose={closeDialog}
        />
      )}
      {toDeactivate && (
        <DeactivateDialog
          definite={"le type"}
          detail="mais restera affiché sur les véhicules qui l'ont déjà"
          name={toDeactivate.name}
          submitting={deactivate.isPending}
          onConfirm={() => handleDeactivate(toDeactivate)}
          onClose={() => setToDeactivate(undefined)}
        />
      )}
      {toReactivate && (
        <ReactivateDialog
          definite="le type"
          name={toReactivate.name}
          submitting={reactivate.isPending}
          onConfirm={() => handleReactivate(toReactivate)}
          onClose={() => setToReactivate(undefined)}
        />
      )}
    </Stack>
  );
}
