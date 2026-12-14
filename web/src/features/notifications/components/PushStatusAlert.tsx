import GuidanceAlert from "../../../shared/components/GuidanceAlert";
import type { PushSupport } from "../../../shared/pwa/pushSupport";

interface PushStatusAlertProps {
  support: PushSupport;
  serverEnabled: boolean;
}

/** Explique pourquoi l'activation est impossible ; rien à afficher quand tout est disponible. */
export default function PushStatusAlert({
  support,
  serverEnabled,
}: PushStatusAlertProps) {
  if (!serverEnabled) {
    return (
      <GuidanceAlert
        severity="info"
        title="Notifications désactivées sur le serveur"
      >
        Aucune clé n'est configurée côté serveur. Contactez l'administrateur
        pour activer les notifications.
      </GuidanceAlert>
    );
  }
  if (support === "unsupported") {
    return (
      <GuidanceAlert
        severity="warning"
        title="Ce navigateur ne permet pas les notifications"
      >
        Utilisez Chrome, Edge ou Safari à jour ; sur iPhone, ajoutez l'appli à
        l'écran d'accueil.
      </GuidanceAlert>
    );
  }
  if (support === "ios-install") {
    return (
      <GuidanceAlert
        severity="info"
        title="Installez d'abord l'application sur l'écran d'accueil"
      >
        Sur iPhone et iPad (iOS 16.4 et plus), les notifications ne fonctionnent
        que depuis l'application installée. Dans Safari, touchez « Partager »
        puis « Sur l'écran d'accueil », ouvrez l'application depuis son icône,
        puis revenez sur cet écran pour activer les notifications.
      </GuidanceAlert>
    );
  }
  if (support === "denied") {
    return (
      <GuidanceAlert
        severity="warning"
        title="Notifications bloquées par le navigateur"
      >
        Autorisez les notifications pour ce site dans les réglages du navigateur
        (icône de cadenas à côté de l'adresse, ou réglages du site), puis
        rechargez la page.
      </GuidanceAlert>
    );
  }
  return null;
}
