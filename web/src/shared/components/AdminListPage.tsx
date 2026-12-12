import AddIcon from "@mui/icons-material/Add";
import BlockIcon from "@mui/icons-material/Block";
import EditIcon from "@mui/icons-material/Edit";
import { Alert, Box, Button, CircularProgress, IconButton, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Tooltip } from "@mui/material";
import { useState, type ReactNode } from "react";
import useNotifSnack from "../../hooks/useNotifSnack";
import ActiveStatusChip from "./ActiveStatusChip";
import DeactivateDialog from "./DeactivateDialog";
import PageTitle from "./PageTitle";
import ReactivateButton from "./ReactivateButton";
import ReactivateDialog from "./ReactivateDialog";

export interface AdminItem {
  id: string;
  name: string;
  isActive: boolean;
}

/** Ce que la page attend d'une mutation TanStack Query (compatible avec `useMutation`). */
export interface AdminMutation<V> {
  mutate: (
    variables: V,
    options?: { onSuccess?: () => void; onError?: (error: unknown) => void; onSettled?: () => void },
  ) => void;
  reset: () => void;
  isPending: boolean;
  isError: boolean;
  error: unknown;
}

export interface AdminListLabels {
  /** Article + nom, ex. « le garage ». */
  definite: string;
  feminine?: boolean;
  /** Texte de la liste vide, ex. « Aucun garage. ». */
  empty: string;
  added: string;
  renamed: string;
  /** Sujet des messages de (dés)activation, ex. « Garage » → « Garage « X » désactivé ». Absent : « « X » désactivé ». */
  subject?: string;
  /** Précision de la désactivation, ex. « mais restera affiché sur les interventions existantes ». */
  deactivateDetail?: string;
}

/** Propriétés transmises au dialogue de nom propre à chaque référentiel. */
export interface AdminNameDialogProps {
  initialName?: string;
  submitting: boolean;
  error: string | null;
  onSubmit: (name: string) => void;
  onClose: () => void;
}

interface AdminListPageProps<T extends AdminItem> {
  /** Titre de la page ; absent quand la liste est un panneau d'une page à onglets. */
  title?: string;
  info?: string;
  items: { data: T[] | undefined; isPending: boolean; isError: boolean; error: unknown };
  errorMessage: (error: unknown) => string;
  labels: AdminListLabels;
  create: AdminMutation<string>;
  rename: AdminMutation<{ id: string; name: string }>;
  deactivate: AdminMutation<string>;
  reactivate: AdminMutation<string>;
  renderNameDialog: (props: AdminNameDialogProps) => ReactNode;
}

/** `null` : création ; une valeur : renommage ; `undefined` : dialogue fermé. */
type Editing<T> = T | null | undefined;

/** Écran d'administration d'un référentiel : liste, ajout, renommage, désactivation et réactivation. */
export default function AdminListPage<T extends AdminItem>(props: AdminListPageProps<T>) {
  const { title, info, items, errorMessage, labels, create, rename, deactivate, reactivate, renderNameDialog } = props;
  const { notifySuccess } = useNotifSnack();
  const [editing, setEditing] = useState<Editing<T>>(undefined);
  const [toDeactivate, setToDeactivate] = useState<T | undefined>(undefined);
  const [toReactivate, setToReactivate] = useState<T | undefined>(undefined);
  const mutation = editing ? rename : create;
  const ending = labels.feminine ? "e" : "";
  const statusMessage = (item: T, verb: string) => `${labels.subject ? `${labels.subject} ` : ""}« ${item.name} » ${verb}${ending}`;

  const closeDialog = () => {
    setEditing(undefined);
    create.reset();
    rename.reset();
  };
  const closeDeactivate = () => {
    setToDeactivate(undefined);
    deactivate.reset();
  };
  const closeReactivate = () => {
    setToReactivate(undefined);
    reactivate.reset();
  };

  const handleSubmit = (name: string) => {
    const onSuccess = () => {
      notifySuccess(editing ? labels.renamed : labels.added);
      closeDialog();
    };
    if (editing) rename.mutate({ id: editing.id, name }, { onSuccess });
    else create.mutate(name, { onSuccess });
  };

  // En cas d'erreur, le dialogue reste ouvert et l'affiche : rien à faire dans `onError`.
  const handleDeactivate = (item: T) =>
    deactivate.mutate(item.id, {
      onSuccess: () => {
        notifySuccess(statusMessage(item, "désactivé"));
        closeDeactivate();
      },
    });
  const handleReactivate = (item: T) =>
    reactivate.mutate(item.id, {
      onSuccess: () => {
        notifySuccess(statusMessage(item, "réactivé"));
        closeReactivate();
      },
    });

  return (
    <Stack gap={2} marginY={title ? 2 : 0}>
      <Stack direction="row" alignItems="center" gap={1}>
        {title ? <PageTitle flexGrow={1}>{title}</PageTitle> : <Box flexGrow={1} />}
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing(null)}>
          Ajouter
        </Button>
      </Stack>
      {info && <Alert severity="info">{info}</Alert>}

      {items.isPending && <CircularProgress aria-label="Chargement" sx={{ alignSelf: "center" }} />}
      {items.isError && <Alert severity="error">{errorMessage(items.error)}</Alert>}
      {items.data && (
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
              {items.data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>
                    <ActiveStatusChip isActive={item.isActive} feminine={labels.feminine} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Renommer">
                      <IconButton aria-label={`Renommer ${item.name}`} onClick={() => setEditing(item)}>
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    {item.isActive ? (
                      <Tooltip title="Désactiver">
                        <IconButton aria-label={`Désactiver ${item.name}`} onClick={() => setToDeactivate(item)}>
                          <BlockIcon />
                        </IconButton>
                      </Tooltip>
                    ) : (
                      <ReactivateButton name={item.name} onClick={() => setToReactivate(item)} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {items.data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3}>{labels.empty}</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}

      {editing !== undefined &&
        renderNameDialog({
          initialName: editing?.name,
          submitting: mutation.isPending,
          error: mutation.isError ? errorMessage(mutation.error) : null,
          onSubmit: handleSubmit,
          onClose: closeDialog,
        })}
      {toDeactivate && (
        <DeactivateDialog
          definite={labels.definite}
          feminine={labels.feminine}
          detail={labels.deactivateDetail}
          name={toDeactivate.name}
          submitting={deactivate.isPending}
          error={deactivate.isError ? errorMessage(deactivate.error) : null}
          onConfirm={() => handleDeactivate(toDeactivate)}
          onClose={closeDeactivate}
        />
      )}
      {toReactivate && (
        <ReactivateDialog
          definite={labels.definite}
          feminine={labels.feminine}
          name={toReactivate.name}
          submitting={reactivate.isPending}
          error={reactivate.isError ? errorMessage(reactivate.error) : null}
          onConfirm={() => handleReactivate(toReactivate)}
          onClose={closeReactivate}
        />
      )}
    </Stack>
  );
}
