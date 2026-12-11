# Tutorat — plan

Site du lycée qui met en relation des tuteurs (terminales) avec des élèves de seconde et de première. Mobile first, et pensé aussi pour PC (staff, référents, admin).

**Principe : aucune pression.** Pas de moyennes, pas de notes, pas d'appel, pas de compteur d'absences, rien d'automatique qui bloque quelqu'un. L'équipe garde simplement l'historique pour savoir ce qui se passe, et agit à la main si besoin.

Nom de travail : `tutorat` (Worker Cloudflare `tutorat`, D1 `tutorat-db-eu`, R2 `tutorat-files`, tout en juridiction UE).

---

## 1. Rôles et droits

Un compte peut cumuler plusieurs rôles (ex. référent + tuteur).

| Rôle         | Qui                                                 | Voit                                 | Peut                                                                                                           |
| ------------ | --------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| **Admin**    | toi                                                 | tout                                 | tout + rôles de l’équipe, journal, déconnecter tout le monde                                                   |
| **Staff**    | administration                                      | tout                                 | tout ce que fait un référent + programmes, classes, calendrier, salles, réglages                               |
| **Référent** | équipe du projet                                    | le suivi (sans les données du lycée) | tout ce qu’il voit, et toute action d’un élève, tuteur ou prof à sa place (§3.12)                              |
| **Tuteur**   | terminales (premières plus tard, réglage)           | ses séances, ses groupes, ses élèves | déclarer matières et chapitres, dispos, accepter des demandes, créer des groupes, publier le contenu de séance |
| **Élève**    | secondes, premières (terminales plus tard, réglage) | ses séances, ses fichiers            | demander un cours, demander un chat, rejoindre un groupe, signaler un problème                                 |

Toute action du staff, des référents et de l'admin va dans le **journal** (qui, quoi, quand, sur quoi, avant/après).

---

## 2. Vocabulaire

- **Créneau** : une heure de cours du lycée, de 55 min, à partir de 8h05. Le staff définit la grille (heure de début et de fin de chaque créneau, par jour).
- **Semaine A / B** : calculées à partir du calendrier saisi par le staff ou l'admin (rentrée, vacances, première semaine A).
- **Dispo** : créneau où un tuteur accepte d'aider, par jour et par semaine A/B, plus des exceptions datées.
- **Demande** : un élève demande de l'aide sur un chapitre, avec un ou plusieurs créneaux possibles.
- **Séance** : une demande acceptée. Un tuteur, 1 à N élèves, 1 ou 2 créneaux d'affilée, une salle.
- **Groupe** : un ensemble d'élèves suivi par un tuteur, avec des séances récurrentes (ex. tous les lundis en semaine A).
- **Conversation** : un fil de chat (séance, groupe, direct ou support).
- **Bibliothèque** : tous les fichiers d'un utilisateur, réutilisables d'une séance à l'autre.

---

## 3. Parcours

### 3.1 Connexion

1. L'élève saisit **son identifiant monlycee.net** (l'adresse complète marche aussi) ; le mail part par Reloop vers `<identifiant>@monlycee.net`, et l'écran suivant ouvre le webmail de l'ENT.
2. Un lien de connexion part par mail ; l'écran suivant rappelle l'adresse et conseille de regarder les spams.
3. Le lien ouvre une session **longue (1 an, renouvelée à chaque visite)**. L'admin ou le staff peut déconnecter une personne ou tout le monde.
4. Tout identifiant monlycee.net est accepté, sauf si le réglage `accès réservé à la liste` est activé : seules les adresses `@monlycee.net` collées par le staff dans la liste d'accès peuvent alors se connecter.

### 3.2 Première visite (tout le monde)

1. Écran d'information : ce que fait le site, et le fait que **les échanges sont visibles par l'équipe et le staff**. L'élève doit l'accepter pour continuer.
2. Niveau (2nde, 1re, Tle), voie (générale, STMG) et classe précise (ex. 1re 4). Les listes de classes sont gérées par le staff.
3. Nom et prénom affichés : devinés depuis l'adresse, puis corrigeables.
4. Installation de l'app (PWA) : guide pas à pas iPhone et Android, avec captures. On peut le passer, sauf si c'est un tuteur et que le staff l'a rendu obligatoire.

### 3.3 Première visite (tuteur en plus)

1. Matières, puis pour chacune les **chapitres** maîtrisés, filtrés par niveau (2nde, 1re), plus la matière « Orientation ».
2. Si le réglage `validation manuelle des tuteurs` est actif, l'écran affiche « Vérification en cours par l'équipe ». Sinon, le tuteur est actif tout de suite.
3. **Dispos** : une grille jour × créneau, avec un onglet A et un onglet B (bouton « copier A vers B »). Le mercredi après-midi et la pause de midi sont inclus.
4. Nombre max d'élèves par séance (défaut 3).

### 3.4 Demander un cours

1. Matière, puis chapitre, et un message facultatif (pas de motif à choisir).
2. Choix d'**un ou plusieurs créneaux**, au moins **48 h** à l'avance. Seuls les créneaux où au moins un tuteur est dispo sont proposés, et le nombre de tuteurs dispo est affiché.
3. Tuteur précis facultatif (parmi ceux déjà vus, ou en cherchant).
4. Envoi. La demande apparaît tout de suite dans « Mes demandes ».

**Qui la reçoit** : les tuteurs actifs qui ont ce chapitre, une dispo sur au moins un des créneaux, et aucune séance ni groupe sur ce créneau. Si un tuteur précis est demandé, il est seul pendant **24 h**, puis la demande part à tous.

**Acceptation** : le premier qui accepte choisit le créneau parmi ceux proposés, puis la salle (voir §3.8). La demande disparaît chez tous les autres. L'élève est notifié.

**Regroupement** : si d'autres demandes portent sur le même chapitre et un créneau compatible, le tuteur les voit ensemble et peut les accepter d'un coup, jusqu'à son maximum. Une nouvelle demande qui correspond à une séance déjà prévue et pas pleine est d'abord proposée à ce tuteur.

**Sans réponse** : après 24 h, les référents sont alertés, et l'élève se voit proposer d'ajouter des créneaux.

### 3.5 Avant la séance

- Rappels la veille et 1 h avant.
- **Annulation** : le tuteur comme l'élève annule à tout moment, en un clic, avec un mot facultatif. Si le tuteur annule, la demande est remise en ligne pour les autres tuteurs et l'élève est prévenu.
- Chaque annulation reste dans l'historique, visible seulement par l'équipe. Pas de délai, pas de justificatif, pas de compteur.

### 3.6 Pendant et après la séance

- Pas d'appel.
- Le tuteur publie le **contenu de séance** : notes, photos du tableau, fichiers, pris dans sa bibliothèque ou importés.
- Pas de notes. Depuis une séance de son historique, chacun peut **signaler un problème** (texte libre), visible seulement par l'équipe. On peut aussi en parler directement dans le chat support.

### 3.7 Groupes

- Le tuteur crée un groupe (nom, matière, chapitres, récurrence : jour + créneau + semaine A, B ou les deux) et choisit les élèves. Chaque élève accepte ou refuse.
- Les séances sont générées à l'avance (4 semaines glissantes), hors vacances, et la salle est réservée si elle est libre. Sinon, la séance va en salle d'études par défaut, marquée « salle en attente ».
- Le groupe a sa conversation, ses fichiers et l'historique de ses séances. Pas de validation par le staff.

### 3.8 Salles

- Le staff crée les salles (nom, capacité en **élèves**, tuteurs non comptés), leurs **créneaux d'ouverture**, et leur accès (tous les tuteurs, ou une liste).
- Une salle par défaut (la salle d'études) reçoit toute séance sans choix.
- Un tuteur qui a accès à des salles choisit parmi celles qui sont libres et assez grandes.
- Quand la salle par défaut dépasse un seuil d'élèves sur un créneau, le staff reçoit une alerte.
- **Planning des salles** (PC) : grille jour × créneau × salle, où l'on glisse-dépose une séance d'une salle à l'autre. Les personnes concernées sont notifiées, et tout reste dans l'historique.

### 3.9 Chats

Quatre types de conversations :

- **Séance** et **groupe** : créées automatiquement.
- **Direct** : possible tout de suite entre deux personnes qui ont déjà eu une séance ensemble. Sinon, on envoie une **demande de chat**, que l'autre accepte ou refuse. Les directs restent ouverts pendant les vacances.
- **Support** : un fil par utilisateur avec « l'équipe ». Chaque réponse est signée du nom du référent ou du membre du staff. Activable ou non (réglage).

Contenu des messages : texte, photos, fichiers (500 Mo max par fichier), et des liens vers une séance, un chapitre ou un fichier. On peut **répondre à un message** précis (swipe vers la droite sur téléphone), qui est alors cité.

**Supprimer une conversation** la masque pour tout le monde sans rien effacer : les deux personnes d’un chat direct peuvent le faire (swipe, avec « Annuler »), et l’équipe pour n’importe quelle conversation. L’équipe la retrouve sous « Supprimées » et peut la restaurer.

La liste se filtre (non lues, directes, séances, groupes, équipe) ; sur téléphone, un swipe vers la gauche marque une conversation lue ou non lue, ou la quitte. Côté équipe, les fils de support sans réponse sont marqués **« À répondre »**, et les conversations se filtrent en un toucher (à répondre, par type, archivées) ; la recherche trouve aussi les participants.

### 3.10 Suspensions

Rien d'automatique, pas d'avertissement ni de blâme. Si c'est vraiment nécessaire, le staff, un référent ou l'admin suspend un compte, à la main, jusqu'à une date ou sans date de fin (jusqu'à ce que l'équipe lève la suspension). Chaque suspension porte deux textes : une **raison interne**, visible seulement côté équipe, et un **message à l'élève**. Un compte suspendu peut se connecter, mais il voit le message et ne peut plus rien demander ni accepter.

### 3.11 Fin d'année

Bouton « Archiver l'année » (staff ou admin, avec une confirmation qui récapitule tout) :

1. supprime les fichiers de R2 ;
2. archive séances, chats et signalements, qui restent consultables par le staff ;
3. fait passer les niveaux (2nde → 1re → Tle → ancien élève), puis redemande la classe à la rentrée.

### 3.12 L'équipe agit à la place de chacun

Le Suivi n'est pas une vitrine en lecture seule : **toute action qu'un élève, un tuteur ou un prof peut faire dans l'app, l'équipe peut la faire pour lui**. En plus, elle peut faire ce que personne d'autre ne peut faire seul : créer une séance de toutes pièces, la réaffecter ou la déplacer.

**Qui** : référents, staff et admin, dans le Suivi. Le staff et l'admin gardent seuls Établissement et Administration (pas de changement).

**Comme si la personne l'avait fait** : mêmes effets, mêmes notifications aux autres personnes concernées, mêmes heures comptées dans l'attestation du tuteur. La personne pour qui l'équipe agit est aussi prévenue (« Une séance a été prévue pour toi… »), puisqu'elle n'a pas cliqué elle-même. Le journal note qui a agi et pour qui (avant/après).

**Ce qui ne bloque pas l'équipe** : le délai de 48 h, les dispos du tuteur, l'exclusivité, le maximum d'élèves du tuteur, les places d'une heure d'ouverture, la capacité de la salle, la suspension de la personne. Dans les formulaires de l'équipe (nouvelle séance, modifier une séance, ajouter un élève, attribuer une demande), chaque règle contournée s'affiche en avertissement avant de valider (« Hugo n'a pas mis de dispo à ce créneau »), jamais en refus. Les pages qu'on remplit en agissant pour quelqu'un, et le glisser-déposer du planning des salles, n'en affichent pas. Seul l'impossible reste refusé : deux séances pour le même tuteur ou le même élève sur le même créneau, un créneau qui n'existe pas, un jour de vacances.

**Messages** : un message écrit par l'équipe est toujours signé de son nom (comme dans le support), jamais au nom de quelqu'un d'autre.

#### Où se trouvent les actions

- **Fiche d'une personne** : un bouton « Agir pour <prénom> » ouvre les actions de ses rôles (élève, tuteur, prof). Chaque action ouvre le même formulaire que celui de la personne, déjà rempli pour elle.
- **Fiche d'une séance, d'une demande, d'un groupe, d'une heure d'ouverture, d'une conversation** : toutes les actions de chaque participant, avec le nom de la personne concernée (« Annuler la place de Léa »), plus les actions propres à l'équipe.
- **Listes du Suivi** (Activité, Échanges, planning) : un bouton de création en haut (« Nouvelle séance », « Nouvelle demande », « Nouveau groupe », « Nouvelle heure d'ouverture », « Nouvelle conversation ») et un menu d'actions sur chaque ligne.
- **Tableau de bord** : chaque alerte propose l'action qui la règle (demande sans réponse → « Attribuer à un tuteur », tuteur à valider → « Valider », salle pleine → « Déplacer »).

#### Toutes les actions

**Séances**

- Créer une séance sans demande : tuteur ou prof, un ou plusieurs élèves, matière et chapitre, date, 1 ou 2 créneaux d'affilée, salle (par défaut : la salle d'études), message facultatif. Elle a sa conversation comme toute séance.
- Créer une série : la même séance chaque semaine A, B ou les deux, jusqu'à une date (c'est un groupe, voir plus bas).
- Changer de tuteur.
- Ajouter un élève, retirer un élève (= annuler sa place, avec un mot facultatif).
- Déplacer : autre date, autre créneau, 1 ou 2 créneaux.
- Changer de chapitre.
- Changer de salle (déjà possible dans le planning des salles).
- Annuler la séance entière, ou la place d'un élève, avec un mot (déjà possible pour la séance entière).
- Remettre un élève dans une séance qu'il avait quittée (« Je reviens »).
- Annuler toutes les séances du jour d'un tuteur (« Je ne peux pas aujourd'hui »).
- Rétablir une séance annulée par erreur.
- Publier, modifier ou retirer le contenu de séance (notes et fichiers) à la place du tuteur.

**Demandes de cours**

- Créer une demande pour un élève : chapitre, message, un ou plusieurs créneaux, tuteur précis facultatif.
- Ajouter des créneaux, en retirer.
- Modifier le chapitre, le message, le tuteur visé.
- Lever l'exclusivité avant les 24 h (la demande part à tous tout de suite).
- Attribuer à un tuteur : choisir le tuteur, le créneau parmi ceux proposés et la salle, ce qui crée la séance comme une acceptation normale. Avec regroupement : attribuer plusieurs demandes compatibles d'un coup au même tuteur, ou ajouter la demande à une séance déjà prévue.
- Refuser pour un tuteur, ou annuler ce refus.
- Annuler la demande (déjà possible), la rouvrir.

**Questions (demandes de chat)**

- Poser une question pour un élève : chapitre et question.
- Donner la question à un tuteur : ouvre le chat direct comme s'il avait répondu le premier.
- Refuser pour un tuteur, annuler, rouvrir.

**Groupes**

- Créer un groupe : tuteur, nom, matière, chapitres, récurrences (jour, créneau, semaine A, B ou les deux, salle), élèves.
- Modifier tout cela, dont changer de tuteur.
- Ajouter un élève directement (sans invitation à accepter) ou l'inviter ; retirer un élève.
- Accepter ou refuser une invitation pour un élève ; faire quitter le groupe.
- Ajouter ou retirer des fichiers du groupe.
- Fermer le groupe, le rouvrir (déjà possible).
- Agir sur une séance générée comme sur toute séance (déplacer, annuler, changer de salle).

**Heures d'ouverture (profs)**

- Créer pour un prof : date, créneaux, salle, places, message, public (niveaux, voies, classes, chapitres).
- Modifier tout cela.
- Inscrire un élève, le désinscrire.
- Annuler.

**Conversations**

- Ouvrir un chat direct entre deux personnes, ou avec une personne (comme le support).
- Envoyer une demande de chat pour quelqu'un, l'accepter ou la refuser pour l'autre.
- Écrire dans toute conversation qu'elle voit (signé de son nom), réagir, joindre des fichiers et des liens.
- Supprimer un message (déjà possible).
- Ajouter ou retirer quelqu'un d'une conversation de séance ou de groupe (suit l'ajout ou le retrait de la séance ou du groupe).

**Tuteurs et profs**

- Matières, chapitres, dispos A/B (déjà possible).
- Absences datées (« Je ne suis pas là le… ») : ajouter, retirer.
- Faire devenir tuteur, arrêter le tutorat.
- Valider un tuteur ou un prof en attente (déjà possible).

**Personnes**

- Créer un compte à la main (e-mail, nom, rôle, niveau, voie, classe) ; la personne se connecte ensuite avec son e-mail.
- Profil, profil scolaire (niveau, voie, classe), profil prof : modifier (déjà possible pour la fiche).
- Suspendre, lever, déconnecter (déjà possible).
- Préférences de notification : modifier pour quelqu'un qui le demande.

**Fichiers**

- Importer un fichier dans la bibliothèque de quelqu'un, le supprimer.

**Ce que l'équipe ne fait pas à la place de quelqu'un** : se connecter, accepter les conditions, faire sa première visite, installer l'app, activer les notifications sur son appareil, lire ses notifications, gérer son lien d'agenda. Ce sont des gestes liés à son appareil ou à son consentement. Signaler un problème n'a pas de sens non plus : l'équipe reçoit les signalements.

---

## 4. Réglages (modifiables par le staff et l'admin)

| Réglage                                            | Défaut  |
| -------------------------------------------------- | ------- |
| Délai minimum d'une demande                        | 48 h    |
| Exclusivité d'un tuteur demandé                    | 24 h    |
| Alerte « demande sans réponse »                    | 24 h    |
| Validation manuelle des tuteurs                    | non     |
| Installation de l'app obligatoire pour les tuteurs | non     |
| Seuil d'alerte de la salle par défaut              | à fixer |
| Accès réservé à la liste importée                  | non     |

**Fonctionnalités activables** (on les éteint sans les supprimer si la direction refuse) : premières tuteurs, terminales élèves, chats directs, chat support, signalements, salles, groupes.

---

## 5. Écrans

### Navigation

Un seul **bouton rond en bas au centre**. Il ouvre une feuille (sheet) avec toutes les destinations, rangées par rôle (Élève, Tuteur, Équipe). Sur PC : la même liste dans une barre latérale fixe. L'en-tête montre le titre de la page et l'accès au profil.

### Élève

- **Accueil** : prochaine séance (date, salle, tuteur), demandes en cours, bouton « Demander de l'aide ».
- **Demander de l'aide** : le formulaire du §3.4.
- **Mes séances** : à venir et passées. Chaque séance → détail (contenu, fichiers, chat, signaler un problème).
- **Groupes**, **Messages**, **Fichiers** (tout, rangé par matière et par séance), **Profil**.

### Tuteur (en plus)

- **Demandes reçues** : cartes regroupées par chapitre et créneau, avec « Accepter » ou « Accepter les 3 ».
- **Mon planning** : semaine A/B, avec séances, groupes et dispos.
- **Mes dispos** : grille modifiable, plus « Je ne suis pas là le… » (exception en 2 taps).
- **Mes matières** : matières et chapitres.
- **Bibliothèque**.

### Équipe (staff, référents, admin), surtout sur PC

Comme un CMS : **chaque nom, séance, salle, chapitre ou groupe est un lien** vers sa fiche, et chaque fiche liste tout ce qui la touche.

- **Tableau de bord** : séances de la semaine, demandes sans tuteur, alertes (signalements, salle pleine, tuteurs à valider), chapitres les plus demandés, tuteurs les plus actifs.
- **Personnes** : tableau filtrable (rôle, niveau, classe, matière, statut). **Actions groupées** (changer de rôle, de classe, suspendre, envoyer une notification). La fiche d'une personne se modifie entièrement (nom, adresse e-mail, niveau, classe, rôles, statut de tuteur, maximum d'élèves, suspension en cours) et montre profil, rôles, dispos, séances, groupes, conversations, annulations, signalements, suspensions, journal, plus « Agir pour » (§3.12).
- **Séances**, **Demandes**, **Groupes**, **Conversations** : listes filtrables, avec création et actions sur chaque ligne (§3.12). Les séances se lisent un jour à la fois, comme le planning des salles, rangées par heure.
- **Planning des salles** : un jour à la fois (flèches, calendrier, « Aujourd'hui »), salles en colonnes et heures en lignes, glisser-déposer.
- **Support** : boîte de réception des fils de support.
- **Notifications groupées** : depuis **Personnes** : filtrer (ex. les 1re 3, les tuteurs de maths), « Tout sélectionner », puis « Envoyer une notification ».
- **Programmes** : matières → niveaux → chapitres. Ajout, renommage, réordonnancement par glisser-déposer, désactivation.
- **Calendrier** : année, vacances, semaines A/B, grille des créneaux (le staff la saisit, aucune valeur codée en dur).
- **Classes** : saisies par le staff. Les langues sont des matières des programmes (Anglais, Espagnol…).
- **Salles**, **Réglages**, **Journal** (admin), **Archiver l'année**.

### Style

Sobre et minimaliste. Pas de texte inutile : les explications apparaissent une fois, au bon endroit (première visite d'un écran), et se ferment. Texte d'au moins 16 px dans les champs sur mobile (pas de zoom iOS). Clair et sombre.

---

## 6. Notifications

| Événement                                               | Destinataire                                     |
| ------------------------------------------------------- | ------------------------------------------------ |
| Nouvelle demande correspondante                         | tuteurs concernés                                |
| Demande acceptée, séance annulée, salle changée         | élèves                                           |
| Rappel veille et 1 h avant                              | tous les participants                            |
| Invitation à un groupe, demande de chat                 | la personne                                      |
| Nouveau message                                         | les participants (regroupés, pas un par message) |
| Demande sans réponse, nouveau signalement, salle pleine | référents (+ staff pour les salles)              |
| Message groupé de l'équipe                              | les destinataires choisis                        |

Canaux : **push web** (PWA) en premier. Le **mail** de connexion sert de secours. Chacun règle ses préférences par type d'événement.

---

## 7. Données (D1)

Tables définies dans `src/shared/db/schema.ts` ; les schémas Zod en sont dérivés.

- **Comptes** : `users` (e-mail, nom affiché, niveau, voie, classe, statut), `user_roles`, `sessions`, `verifications` (Better Auth).
- **Lycée** : `school_years`, `holidays`, `periods` (créneaux : jour, numéro, début, fin), `classes`.
- **Programmes** : `subjects` (nom, voie, actif), `chapters` (matière, niveau, ordre, titre, actif).
- **Tuteurs** : `tutor_subjects` (tuteur, matière), `tutor_chapters`, `availabilities` (tuteur, jour, créneau, semaine A/B), `availability_exceptions` (tuteur, date, créneau, dispo oui/non).
- **Demandes et séances** : `requests` (élève, chapitre, message, tuteur visé, statut), `request_slots` (date, créneau), `request_offers` (demande, tuteur, statut), `lessons` (tuteur, chapitre, date, premier créneau, durée en créneaux, salle, groupe, statut), `lesson_students`, `lesson_contents`, `cancellations` (qui, quand, mot facultatif).
- **Groupes** : `groups`, `group_members` (statut d'invitation), `group_schedules`.
- **Salles** : `rooms` (nom, capacité, par défaut), `room_openings` (jour, créneau, semaine), `room_access`.
- **Chat** : `conversations` (type, séance ou groupe lié), `conversation_members`, `messages`, `chat_requests`.
- **Fichiers** : `files` (propriétaire, clé R2, nom, type, taille), `file_links` (fichier ↔ séance, message, groupe).
- **Équipe** : `reports` (signalements), `suspensions` (type, fin, raison interne, message), `alerts`, `audit_log`, `settings`, `feature_flags`, `push_subscriptions`, `notification_preferences`, `notifications`.

---

## 8. Technique

- **Stack** : la stack web habituelle (React + TanStack, Hono sur Workers, Drizzle sur D1, Better Auth, Zod, Vite+).
- **Connexion** : plugin magic link de Better Auth, envoyé avec ton service mail. Plugin admin de Better Auth pour la révocation des sessions (son « impersonate » est fermé : l’équipe passe par « Agir pour »).
- **Chat temps réel** : un Durable Object par conversation (WebSocket). Les messages sont aussi écrits dans D1, pour l'historique et la vue équipe.
- **Fichiers** : R2, envoi direct depuis le navigateur par URL signée (500 Mo ne passent pas par le Worker).
- **Push** : Web Push (clés VAPID) depuis le Worker. Une librairie compatible Workers sera choisie au moment de le construire.
- **Tâches planifiées** (Cron Triggers) : rappels, fin d'exclusivité à 24 h, alertes de demande sans réponse, génération des séances de groupe.
- **Programmes** : je prépare un fichier de départ avec les chapitres des programmes officiels (2nde GT, 1re générale et STMG). Il est importé dans D1, puis le staff le modifie depuis le site.

---

## 9. Ordre de construction

Tout sort en une fois, mais on construit dans cet ordre, chaque étape testée avant la suivante :

1. Squelette du projet, design system, navigation (bouton central + sheet).
2. Connexion par lien, sessions longues, rôles, première visite.
3. Back-office : programmes, calendrier, créneaux, classes, réglages, fonctionnalités activables, journal.
4. Profil tuteur : matières, chapitres, dispos A/B, exceptions.
5. Demandes, matching, acceptation, regroupement, annulations.
6. Salles et planning glisser-déposer.
7. Séances : contenu, bibliothèque de fichiers (R2).
8. Chats (séance, direct, demande de chat, support) en temps réel.
9. Groupes récurrents.
10. Notifications push et mail, guide d'installation iPhone/Android.
11. Signalements, suspensions, alertes, tableau de bord, actions groupées.
12. Archivage de l'année, passage de niveau.
