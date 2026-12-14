import { Alert, CircularProgress, Stack } from "@mui/material";
import PageTitle from "../../../shared/components/PageTitle";
import { detectPushSupport } from "../../../shared/pwa/pushSupport";
import { pushErrorMessage } from "../api/pushErrors";
import { useVapidPublicKey } from "../api/pushQueries";
import PushStatusAlert from "../components/PushStatusAlert";
import DeviceSection from "../components/DeviceSection";

/** Écran « Notifications » : abonnement push de l'appareil courant, libellé et filtres. */
export default function NotificationsPage() {
  const support = detectPushSupport();
  const vapid = useVapidPublicKey();
  const serverEnabled = vapid.data?.enabled ?? false;

  return (
    <Stack gap={2} marginY={2}>
      <PageTitle>Mes notifications</PageTitle>
      {vapid.isLoading && (
        <CircularProgress
          aria-label="Chargement"
          sx={{ alignSelf: "center" }}
        />
      )}
      {vapid.isError && (
        <Alert severity="error">{pushErrorMessage(vapid.error)}</Alert>
      )}
      {vapid.data && (
        <PushStatusAlert support={support} serverEnabled={serverEnabled} />
      )}
      {vapid.data && support === "available" && serverEnabled && (
        <DeviceSection publicKey={vapid.data.publicKey} />
      )}
    </Stack>
  );
}
