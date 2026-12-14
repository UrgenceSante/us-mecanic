import {
  Alert,
  CircularProgress,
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
import ActiveStatusChip from "../../../shared/components/ActiveStatusChip";
import DeactivateDialog from "../../../shared/components/DeactivateDialog";
import ReactivateButton from "../../../shared/components/ReactivateButton";
import ReactivateDialog from "../../../shared/components/ReactivateDialog";
import ErrorHandler from "../../../components/Utils/Error/ErrorHandler";
import PageTitle from "../../../shared/components/PageTitle";
import useBelow from "../../../shared/hooks/useBelow";
import useNotifSnack from "../../../hooks/useNotifSnack";
import { useCreateCompany, useCompanies, useDeactivateCompany, useReactivateCompany, useRenameCompany } from "../api/companyQueries";
import { companyErrorMessage } from "../api/companyErrors";
import CompanyCards from "../components/CompanyCards";
import CompanyNameDialog from "../components/CompanyNameDialog";
import type { Company } from "../types/company";

/** `null` : création ; une société : renommage ; `undefined` : dialogue fermé. */
type Editing = Company | null | undefined;

export default function CompaniesPage() {
  const { notifySuccess, notifyError } = useNotifSnack();
  const compact = useBelow("sm");
  const [editing, setEditing] = useState<Editing>(undefined);
  const [toDeactivate, setToDeactivate] = useState<Company | undefined>(undefined);
  const [toReactivate, setToReactivate] = useState<Company | undefined>(undefined);

  const companies = useCompanies(true);
  const create = useCreateCompany();
  const rename = useRenameCompany();
  const deactivate = useDeactivateCompany();
  const reactivate = useReactivateCompany();

  const mutation = editing ? rename : create;

  const closeDialog = () => {
    setEditing(undefined);
    create.reset();
    rename.reset();
  };

  const handleSubmit = (name: string) => {
    const onSuccess = () => {
      notifySuccess(editing ? "Société renommée" : "Société ajoutée");
      closeDialog();
    };
    if (editing) rename.mutate({ id: editing.id, name }, { onSuccess });
    else create.mutate(name, { onSuccess });
  };

  const handleDeactivate = (company: Company) =>
    deactivate.mutate(company.id, {
      onSuccess: () => notifySuccess(`Société « ${company.name} » désactivée`),
      onError: (error) => notifyError(companyErrorMessage(error)),
      onSettled: () => setToDeactivate(undefined),
    });

  const handleReactivate = (company: Company) =>
    reactivate.mutate(company.id, {
      onSuccess: () => notifySuccess(`Société « ${company.name} » réactivée`),
      onError: (error) => notifyError(companyErrorMessage(error)),
      onSettled: () => setToReactivate(undefined),
    });

  return (
    <Stack gap={2} marginY={2}>
      <Stack direction="row" alignItems="center" gap={1}>
        <PageTitle flexGrow={1}>Sociétés</PageTitle>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing(null)}>
          Ajouter
        </Button>
      </Stack>
      <Alert severity="info">
        Une société désactivée n'est plus proposée comme propriétaire ni comme locataire, mais reste affichée sur les véhicules et locations qui la citent.
      </Alert>

      {companies.isError ? (
        <ErrorHandler error={companies.error} />
      ) : companies.isLoading ? (
        <CircularProgress aria-label="Chargement" sx={{ alignSelf: "center" }} />
      ) : compact ? (
        <Paper>
          <CompanyCards
            companies={companies.data ?? []}
            deactivating={deactivate.isPending}
            onRename={setEditing}
            onDeactivate={setToDeactivate}
            reactivating={reactivate.isPending}
            onReactivate={setToReactivate}
          />
        </Paper>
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
              {(companies.data ?? []).map((company) => (
                <TableRow key={company.id}>
                  <TableCell>{company.name}</TableCell>
                  <TableCell>
                    <ActiveStatusChip isActive={company.isActive} feminine />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Renommer">
                      <IconButton aria-label={`Renommer ${company.name}`} onClick={() => setEditing(company)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    {company.isActive && (
                      <Tooltip title="Désactiver">
                        <IconButton
                          aria-label={`Désactiver ${company.name}`}
                          disabled={deactivate.isPending}
                          onClick={() => setToDeactivate(company)}
                        >
                          <BlockIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    {!company.isActive && (
                      <ReactivateButton name={company.name} disabled={reactivate.isPending} onClick={() => setToReactivate(company)} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {companies.data?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3}>Aucune société.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}

      {editing !== undefined && (
        <CompanyNameDialog
          initialName={editing?.name}
          submitting={mutation.isPending}
          error={mutation.isError ? companyErrorMessage(mutation.error) : null}
          onSubmit={handleSubmit}
          onClose={closeDialog}
        />
      )}
      {toDeactivate && (
        <DeactivateDialog
          definite={"la société"}
          detail="mais restera affichée sur les véhicules et locations qui la citent"
          feminine
          name={toDeactivate.name}
          submitting={deactivate.isPending}
          onConfirm={() => handleDeactivate(toDeactivate)}
          onClose={() => setToDeactivate(undefined)}
        />
      )}
      {toReactivate && (
        <ReactivateDialog
          definite="la société"
          feminine
          name={toReactivate.name}
          submitting={reactivate.isPending}
          onConfirm={() => handleReactivate(toReactivate)}
          onClose={() => setToReactivate(undefined)}
        />
      )}
    </Stack>
  );
}
