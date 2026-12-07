# Tutorat — plan

Site du lycée qui met en relation des tuteurs (terminales) avec des élèves de seconde et de première. Mobile first, et pensé aussi pour PC (staff, référents, admin).

**Principe : aucune pression.** Pas de moyennes, pas de notes, pas d'appel, pas de compteur d'absences, rien d'automatique qui bloque quelqu'un. L'équipe garde simplement l'historique pour savoir ce qui se passe, et agit à la main si besoin.

Nom de travail : `tutorat` (Worker Cloudflare `tutorat`, D1 `tutorat-db`, R2 `tutorat-files`).

---

## 1. Rôles et droits

Un compte peut cumuler plusieurs rôles (ex. référent + tuteur).

| Rôle         | Qui                                                 | Voit                                 | Peut                                                                                                              |
| ------------ | --------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| **Admin**    | toi                                                 | tout                                 | tout + rôles, réglages, journal, « voir comme », déconnecter tout le monde                                        |
| **Staff**    | administration                                      | tout                                 | tout modifier : salles, séances, suspensions, calendrier, matières, chats (suppression)                           |
| **Référent** | équipe du projet                                    | tout                                 | répondre au support, suivre les signalements, suspendre, déplacer des séances. **Ne peut pas** supprimer de chats |
| **Tuteur**   | terminales (premières plus tard, réglage)           | ses séances, ses groupes, ses élèves | déclarer matières et chapitres, dispos, accepter des demandes, créer des groupes, publier le contenu de séance    |
| **Élève**    | secondes, premières (terminales plus tard, réglage) | ses séances, ses fichiers            | demander un cours, demander un chat, rejoindre un groupe, signaler un problème                                    |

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

1. L'élève saisit son **identifiant monlycee.net**. Le site complète `@monlycee.net` et vérifie le format (lettres, points, chiffres).
2. Un lien de connexion part par mail. L'écran suivant affiche un bouton **« Ouvrir ma messagerie »** qui pointe vers `https://web-mail.monlycee.net`.
3. Le lien ouvre une session **longue (1 an, renouvelée à chaque visite)**. L'admin ou le staff peut déconnecter une personne ou tout le monde.
4. Pour l'instant, toute adresse monlycee.net est acceptée. Plus tard, une liste d'identifiants importée par le staff pourra restreindre l'accès (réglage `accès réservé à la liste`).

### 3.2 Première visite (tout le monde)

1. Écran d'information : ce que fait le site, et le fait que **les échanges sont visibles par l'équipe et le staff**. L'élève doit l'accepter pour continuer.
2. Niveau (2nde, 1re, Tle), voie (générale, STMG) et classe précise (ex. 1re 4). Les listes de classes sont gérées par le staff.
3. Nom et prénom affichés : déduits de l'identifiant, puis corrigeables.
4. Mail perso **facultatif**, seulement pour les notifications.
5. Installation de l'app (PWA) : guide pas à pas iPhone et Android, avec captures. On peut le passer, sauf si c'est un tuteur et que le staff l'a rendu obligatoire.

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

Contenu des messages : texte, photos, fichiers (500 Mo max par fichier), et des liens vers une séance, un chapitre ou un fichier.

### 3.10 Suspensions

Rien d'automatique, pas d'avertissement ni de blâme. Si c'est vraiment nécessaire, le staff, un référent ou l'admin suspend (avec date de fin) ou bloque un compte, à la main. Chaque suspension porte deux textes : une **raison interne**, visible seulement côté équipe, et un **message à l'élève**. Un compte suspendu peut se connecter, mais il voit le message et ne peut plus rien demander ni accepter.

### 3.11 Fin d'année

Bouton « Archiver l'année » (staff ou admin, avec une confirmation qui récapitule tout) :

1. supprime les fichiers de R2 ;
2. archive séances, chats et signalements, qui restent consultables par le staff ;
3. fait passer les niveaux (2nde → 1re → Tle → ancien élève), puis redemande la classe à la rentrée.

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
- **Personnes** : tableau filtrable (rôle, niveau, classe, matière, statut). **Actions groupées** (changer de rôle, de classe, suspendre, envoyer une notification). La fiche d'une personne montre profil, rôles, dispos, séances, groupes, conversations, annulations, signalements, suspensions, journal, plus « Voir comme » (admin seulement).
- **Séances**, **Demandes**, **Groupes**, **Conversations** : listes filtrables.
- **Planning des salles** : glisser-déposer.
- **Support** : boîte de réception des fils de support.
- **Notifications groupées** : choisir des destinataires par filtre (ex. toutes les 1re 3, tous les tuteurs de maths), écrire, envoyer.
- **Programmes** : matières → niveaux → chapitres. Ajout, renommage, réordonnancement par glisser-déposer, désactivation.
- **Calendrier** : année, vacances, semaines A/B, grille des créneaux (le staff la saisit, aucune valeur codée en dur).
- **Classes** et **langues proposées** : saisies par le staff.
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

Canaux : **push web** (PWA) en premier. Le **mail perso** sert de secours s'il est renseigné, sinon l'adresse monlycee.net. Chacun règle ses préférences par type d'événement.

---

## 7. Données (D1)

Tables définies dans `src/shared/db/schema.ts` ; les schémas Zod en sont dérivés.

- **Comptes** : `users` (identifiant, nom affiché, mail perso, niveau, voie, classe, statut), `user_roles`, `sessions`, `verifications` (Better Auth).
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
- **Connexion** : plugin magic link de Better Auth, envoyé avec ton service mail. Plugin admin de Better Auth pour « voir comme » et la révocation des sessions.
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
11. Signalements, suspensions, alertes, tableau de bord, actions groupées, « voir comme ».
12. Archivage de l'année, passage de niveau.
