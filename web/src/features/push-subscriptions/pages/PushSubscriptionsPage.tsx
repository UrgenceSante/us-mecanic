import { Alert, CircularProgress, Stack } from "@mui/material";
import { useMemo, useState } from "react";
import useNotifSnack from "../../../hooks/useNotifSnack";
import { problemMessage } from "../../../shared/api/problemMessage";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import PageTitle from "../../../shared/components/PageTitle";
import useDocumentTitle from "../../../shared/hooks/useDocumentTitle";
import { useCompanies } from "../../companies/api/companyQueries";
import { useDeletePushSubscription, usePushSubscriptions } from "../api/pushSubscriptionQueries";
import PushSubscriptionsTable from "../components/PushSubscriptionsTable";
import { deviceName } from "../components/subscriptionFormat";
import type { PushSubscription } from "../types/pushSubscription";

/** Administration des appareils abonnés aux notifications push : liste et suppression (téléphone perdu ou rendu). */
export default function PushSubscriptionsPage() {
  useDocumentTitle("Appareils abonnés");
  const { notifySuccess } = useNotifSnack();
  const subscriptions = usePushSubscriptions();
  const companies = useCompanies(true);
  const remove = useDeletePushSubscription();
  const [toDelete, setToDelete] = useState<PushSubscription | undefined>(undefined);
  const companyNames = useMemo(() => new Map((companies.data ?? []).map((c) => [c.id, c.name])), [companies.data]);

  const close = () => {
    setToDelete(undefined);
    remove.reset();
  };
  const confirm = (subscription: PushSubscription) =>
    remove.mutate(subscription.id, {
      onSuccess: () => {
        notifySuccess(`Appareil « ${deviceName(subscription)} » supprimé`);
        close();
      },
    });

  return (
    <Stack gap={2} marginY={2}>
      <PageTitle>Appareils abonnés</PageTitle>
      <Alert severity="info">
        Un appareil supprimé ne reçoit plus de notifications ; il peut se réabonner depuis l'écran des notifications.
      </Alert>
      {subscriptions.isPending && <CircularProgress aria-label="Chargement" sx={{ alignSelf: "center" }} />}
      {subscriptions.isError && <Alert severity="error">{problemMessage(subscriptions.error)}</Alert>}
      {companies.isError && (
        <Alert severity="error">Les sociétés n'ont pas pu être chargées : {problemMessage(companies.error)}</Alert>
      )}
      {subscriptions.data && !companies.isError && (
        <PushSubscriptionsTable
          subscriptions={subscriptions.data}
          companyNames={companyNames}
          empty="Aucun appareil abonné."
          onDelete={setToDelete}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title="Supprimer l'appareil"
          confirmLabel="Supprimer"
          submitting={remove.isPending}
          error={remove.isError ? problemMessage(remove.error) : null}
          onConfirm={() => confirm(toDelete)}
          onClose={close}
        >
          Supprimer l'appareil « {deviceName(toDelete)} » ? Il ne recevra plus de notifications.
        </ConfirmDialog>
      )}
    </Stack>
  );
}
