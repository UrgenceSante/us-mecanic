# Phase 7 — Notifications

Statut : validée le 2026-12-14 (choix délégués)

## Contexte et objectif

Le gestionnaire d'un parc d'ambulances, de véhicules funéraires et PSL ne consulte pas le tableau de bord toute la
journée. Il doit être prévenu sans avoir à le consulter quand un contrôle technique ou un agrément ARS approche ou
est dépassé, quand un véhicule est signalé en panne ou immobilisé, quand une action de réparation prend du retard.

La phase 7 reprend dans la nouvelle API les abonnements push de l'ancienne (`api/Notifications/Subscriptions`,
écran historique `web/src/components/Subscription/`, qui ne fait que lister `userId` et `endpoint`) et y branche
les alertes d'échéances et de problèmes. Canal unique : **notification push web** (Web Push, clés VAPID, service
worker), sur ordinateur, téléphone et iPad.

## Utilisateurs et rôles

- **Gestionnaire du parc** : abonne ses appareils, choisit ses filtres, reçoit les alertes.
- Pas d'authentification en développement (ADR 0001) : un abonnement est donc rattaché à un **appareil** (le
  navigateur), pas à une personne. En prod, l'identifiant Keycloak (`sub`) est enregistré en plus. Rôles : phase 9.

## User stories

### Must

**US1 — S'abonner depuis un appareil**
En tant que gestionnaire, je veux activer les notifications sur mon ordinateur, mon téléphone ou mon iPad, afin
d'être prévenu sans ouvrir l'application.
- [ ] Écran « Notifications » (remplace « Abonnements », même entrée de menu) : bouton « Activer sur cet appareil »,
      qui demande l'autorisation du navigateur puis enregistre l'abonnement auprès de l'API.
- [ ] Libellé facultatif de l'appareil (50 caractères au plus, ex. « iPad atelier »), modifiable.
- [ ] Autorisation refusée par le navigateur : message « Notifications bloquées par le navigateur » et marche à
      suivre ; navigateur sans Web Push : « Ce navigateur ne permet pas les notifications ».
- [ ] iPhone / iPad : l'application est installable sur l'écran d'accueil (manifeste web) ; l'écran explique qu'il
      faut l'installer avant d'activer (exigence d'iOS 16.4 et plus).
- [ ] « Désactiver sur cet appareil » supprime l'abonnement côté API et côté navigateur.
- [ ] Bouton « Envoyer une notification de test » pour l'appareil courant.
- [ ] Réabonner le même appareil met à jour l'abonnement existant (même `endpoint`), sans doublon.

**US2 — Filtrer ce que je reçois**
En tant que gestionnaire, je veux choisir les types d'alerte et les sociétés suivies, afin de ne recevoir que ce
qui me concerne (ex. le responsable PSL ne suit que la société PSL).
- [ ] Types d'événement (cases à cocher, toutes cochées par défaut) : échéance proche, échéance dépassée, problème
      signalé, problème immobilisant, action en retard. Au moins un type coché.
- [ ] Sociétés : « Toutes » (par défaut) ou une liste de sociétés actives. Un véhicule correspond si sa société
      propriétaire **ou** son utilisateur actuel (location en cours) est dans la liste, comme le filtre du tableau
      de bord (phase 5 bis). « Toutes » inclut les véhicules sans propriétaire renseigné.
- [ ] Filtres enregistrés par abonnement (par appareil), appliqués dès l'alerte suivante.

**US3 — Alertes de problèmes immédiates**
En tant que gestionnaire, je veux être prévenu dès qu'un problème est signalé ou qu'un véhicule est déclaré
immobilisant, afin de réorganiser les transports sans attendre.
- [ ] Création d'un signalement → alerte « Problème signalé », envoyée dans la minute.
- [ ] Analyse qui passe un problème à immobilisant (ou création déjà immobilisante) → alerte « Véhicule
      immobilisé ». Pas de nouvelle alerte si le problème l'était déjà.
- [ ] L'envoi ne bloque ni ne fait échouer l'enregistrement : un échec d'envoi est journalisé, la saisie réussit.

**US4 — Alertes quotidiennes d'échéances et d'actions**
En tant que gestionnaire, je veux être prévenu quand une échéance devient proche ou dépassée et quand une action de
résolution passe en retard, afin d'anticiper les immobilisations administratives.
- [ ] Un traitement de l'API (hosted service) s'exécute une fois par jour à 07:00 heure de Paris (heure
      configurable) et compare l'état du jour à celui déjà notifié.
- [ ] Échéance qui passe à « Proche » → une alerte ; à « Dépassée » → une alerte (même si « Proche » a été sauté).
- [ ] Action non close dont l'échéance est strictement antérieure à aujourd'hui → une alerte « Action en retard »
      (règle `BlockingLevelAt` existante).
- [ ] Jamais deux alertes pour le même objet dans le même état (voir Règles métier), y compris après un
      redémarrage de l'API ou deux instances du traitement le même jour.
- [ ] API arrêtée à 07:00 : le traitement s'exécute au démarrage suivant s'il n'a pas tourné ce jour-là.
- [ ] Véhicules sortis du parc ignorés ; échéances désactivées ignorées.

**US5 — Contenu et clic**
En tant que gestionnaire, je veux une notification courte et cliquable, afin d'agir en un geste.
- [ ] Titre = type d'alerte ; corps = immatriculation, n° interne s'il existe, et objet (nom du type d'échéance,
      date ou km dû ; nature du problème si analysé ; type d'action). Rien d'autre.
- [ ] Le clic ouvre la fiche du véhicule (section concernée) dans l'application, ou la page d'accueil si l'objet
      n'existe plus.
- [ ] Plus de 5 alertes pour un même abonnement lors d'un même traitement quotidien → une seule notification
      groupée « N nouvelles alertes » qui ouvre le tableau de bord.

**US6 — Écran d'administration des abonnements**
En tant que gestionnaire, je veux voir et supprimer les appareils abonnés, afin de retirer un téléphone perdu ou
rendu.
- [ ] Liste : libellé de l'appareil, navigateur et système (déduits à l'abonnement), date de création, dernier
      envoi réussi, filtres résumés. Ni `endpoint` complet, ni identifiant d'utilisateur affichés.
- [ ] Suppression après confirmation nommant l'appareil.
- [ ] Un abonnement refusé par le service push (HTTP 404 ou 410) est supprimé automatiquement.
- [ ] L'écran historique (`components/Subscription/`) et l'appel à l'ancienne API sont retirés ; l'URL
      `#/notification-subscriptions` mène au nouvel écran.

**US7 — Données personnelles et secrets**
- [ ] Aucune donnée personnelle dans les notifications : ni nom de conducteur ou de patient, ni position GPS, ni
      texte libre (commentaire de signalement, texte d'analyse), qui peut contenir un nom.
- [ ] Logs : identifiant d'abonnement, type d'alerte, identifiant d'objet, code de retour ; jamais l'`endpoint`,
      les clés de l'abonnement ni l'identifiant Keycloak.
- [ ] Clés VAPID lues dans la configuration (secret de déploiement), jamais dans le dépôt ; sans clé configurée,
      l'API démarre, les notifications sont désactivées et l'écran l'indique.
- [ ] Endpoints authentifiés par la politique par défaut ; seule la clé publique VAPID est lisible par le front.

### Should

- **US8 — Notifications fictives en démonstration** : `scripts/demo-seed.sh` laisse au moins une échéance qui
  deviendra proche le lendemain, pour montrer une alerte réelle.

### Could

- Résumé quotidien optionnel (une notification « État du parc » chaque matin, même sans changement).
- Notification quand un problème est résolu ou une échéance réalisée.

## Règles métier

- Un abonnement = un appareil (`endpoint` unique), ses clés, un libellé, des filtres (types, sociétés), en prod
  l'identifiant Keycloak de la personne qui l'a créé.
- Journal des alertes émises : clé unique (type d'événement, objet, état). Échéance : (échéance, Proche) et
  (échéance, Dépassée) ; action : (action, En retard) ; problème : (problème, Signalé) et (problème, Immobilisant).
  Une échéance réalisée crée une nouvelle échéance, donc de nouvelles alertes possibles.
- Retour à « À jour » (correction de km, report de date) : pas d'alerte ; un nouveau passage à « Proche » ne
  réalerte pas (la clé existe déjà). Simplicité assumée.
- **Amorçage** : le premier traitement après la mise en service enregistre les états existants dans le journal
  **sans envoyer**, pour éviter une avalanche d'alertes sur un parc déjà en retard.
- L'alerte est inscrite au journal même si aucun abonnement ne correspond (un abonné ajouté ensuite ne reçoit pas
  l'historique) ; l'appareil voit le passé sur le tableau de bord.
- Seuils « Proche » : ceux du type d'échéance, sinon les seuils globaux (phase 2), inchangés.
- Envoi : durée de vie de la notification 24 h ; un échec réseau est retenté une fois, puis abandonné et journalisé.

## Choix faits en l'absence du propriétaire

| Sujet | Choix | Raison |
|---|---|---|
| Canal | Web Push seul | Continuité de l'existant, aucun serveur à ajouter, fonctionne sur les appareils de l'équipe. |
| Courriel | Écarté | Nécessite un serveur SMTP et des adresses (données personnelles). |
| Résumé quotidien | Non (Could) ; regroupement au-delà de 5 alertes | Les alertes du matin forment déjà un résumé ; le regroupement évite d'inonder l'écran. |
| Problèmes | Alerte immédiate (signalé, immobilisant) | Un véhicule indisponible change le planning du jour. |
| Échéances et actions | Détection quotidienne à 07:00 | Ces états changent avec la date ; une fois par jour suffit, avant la prise de service. |
| Abonné | L'appareil, pas l'utilisateur | Pas d'utilisateur en dev (ADR 0001) ; un gestionnaire a plusieurs appareils aux besoins différents. |
| Filtre société | Propriétaire ou utilisateur actuel | Même règle que le tableau de bord, déjà comprise. |
| Pas de doublon | Journal (objet, état), sans réalerte après un retour à « À jour » | Simple et vérifiable ; le tableau de bord reste la référence. |
| Mise en service | Amorçage silencieux | Évite des centaines d'alertes le premier matin. |
| Contenu | Immatriculation, n° interne, type d'objet ; jamais de texte libre | Immatriculation de véhicule de société, pas une donnée personnelle ; un commentaire peut en contenir. |
| Données de l'ancienne API | Pas de reprise des abonnements | Principe de la roadmap ; chacun réactive ses appareils en un clic. |
| iOS | Manifeste web minimal, pas de mode hors ligne | Requis par iOS pour le push ; le cache hors ligne est un autre sujet. |

## Hors périmètre

- Courriel, SMS, messagerie (Teams, WhatsApp), appel.
- Notifications aux conducteurs ; alertes de géolocalisation, de trajet ou de position.
- Seuils d'alerte propres à un abonnement (les seuils « Proche » restent ceux des types d'échéance).
- Historique des notifications consultable dans l'application, accusé de lecture, escalade.
- Mode hors ligne de l'application (cache du service worker).
- Reprise des abonnements de l'ancienne API ; restriction par rôle (phase 9).

## Impact sur le modèle de données

Migrations de création de tables uniquement (pas d'accord du propriétaire requis) :
- **Abonnement push** (nouveau) : endpoint (unique), clés p256dh et auth, libellé, navigateur et système,
  identifiant Keycloak facultatif, types d'événement suivis, sociétés suivies (vide = toutes), date de création,
  dernier envoi réussi.
- **Alerte émise** (nouveau, journal) : type d'événement, identifiant de l'objet, état, véhicule, date ; clé unique
  (type, objet, état).
- **Exécution du traitement quotidien** (nouveau) : date métier exécutée (unique), début, fin, nombre d'alertes.
- Ports Application : `IPushSender` (adaptateur Web Push / VAPID dans Infrastructure) ; la date métier vient de
  l'horloge déjà utilisée par l'API (`TimeProvider`).

## Questions ouvertes

- **Déploiement (accord du propriétaire)** : ajout des secrets `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` et du
  contact VAPID (`mailto:` d'une adresse générique de service) dans `deploy/` et les environnements : PR soumise à
  accord. Quelle adresse générique utiliser ?
- **Rôles (phase 9)** : proposition : un lecteur peut s'abonner ; seul le gestionnaire voit et supprime les
  abonnements des autres.
- **Durée de conservation** du journal des alertes : proposition 13 mois, purge par le traitement quotidien.
- **Appareils partagés** (iPad d'atelier) : convient-il qu'un abonnement survive au changement de personne ?

## Décisions complémentaires (orchestrateur, 2026-12-14)

- Contact VAPID : une valeur de configuration (`Push:Contact`, au format `mailto:`) renseignée par le propriétaire au déploiement.
- Journal des alertes émises : conservé 13 mois.
- Appareil partagé (iPad d'atelier) : l'abonnement reste celui de l'appareil quand la personne change.

### Décision complémentaire (orchestrateur, #271)
- Le dédoublonnage du traitement quotidien porte sur l'occurrence d'une échéance (identifiant, date due, km dus).
  Une échéance réalisée ou dont la date / les km dus sont reportés est donc une nouvelle occurrence et peut
  être de nouveau alertée. Écart assumé à la règle « pas de nouvelle alerte après report » : il va vers plus
  d'alertes, jamais vers des doublons, et reste la solution la plus simple.
