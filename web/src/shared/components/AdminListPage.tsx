import AddIcon from "@mui/icons-material/Add";
import { Alert, Box, Button, CircularProgress, Stack } from "@mui/material";
import { useState, type ReactNode } from "react";
import type { AdminItem } from "./AdminItemsTable";
import useNotifSnack from "../../hooks/useNotifSnack";
import AdminItemsTable from "./AdminItemsTable";
import DeactivateDialog from "./DeactivateDialog";
import PageTitle from "./PageTitle";
import ReactivateDialog from "./ReactivateDialog";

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

/** Message de succès d'une (dés)activation, accordé au genre du référentiel. */
function statusMessage(labels: AdminListLabels, name: string, verb: string): string {
  const subject = labels.subject ? `${labels.subject} ` : "";
  return `${subject}« ${name} » ${verb}${labels.feminine ? "e" : ""}`;
}

/** Écran d'administration d'un référentiel : liste, ajout, renommage, désactivation et réactivation. */
export default function AdminListPage<T extends AdminItem>(props: AdminListPageProps<T>) {
  const { title, info, items, errorMessage, labels, create, rename, deactivate, reactivate, renderNameDialog } = props;
  const { notifySuccess } = useNotifSnack();
  const [editing, setEditing] = useState<Editing<T>>(undefined);
  const [toDeactivate, setToDeactivate] = useState<T | undefined>(undefined);
  const [toReactivate, setToReactivate] = useState<T | undefined>(undefined);
  const mutation = editing ? rename : create;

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
        notifySuccess(statusMessage(labels, item.name, "désactivé"));
        closeDeactivate();
      },
    });
  const handleReactivate = (item: T) =>
    reactivate.mutate(item.id, {
      onSuccess: () => {
        notifySuccess(statusMessage(labels, item.name, "réactivé"));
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
        <AdminItemsTable
          items={items.data}
          feminine={labels.feminine}
          empty={labels.empty}
          onRename={setEditing}
          onDeactivate={setToDeactivate}
          onReactivate={setToReactivate}
        />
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
