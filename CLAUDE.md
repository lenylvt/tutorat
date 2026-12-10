# Tutorat

Peer tutoring for one French lycée. The full product spec is `PLAN.md` (roles, journeys, settings, screens, notifications, data). The UI is in French; code and docs in English.

## UI decisions (override the global web UI rules)

- Every dialog grows out of the button that opened it (`<ButtonMorph />` from `lib/screen/button-morph.tsx`, already in `ui/dialog.tsx` and `ui/alert-dialog.tsx`); use those, not a drawer or sheet.
- Nothing focuses a field by itself (no `autoFocus`): the keyboard only opens on a tap.
- coss ui only: components from `src/web/lib/ui/`, Lucide icons, Inter + Geist Mono. No Hugeicons, no shadcn re-adds.
- App frame: grey frame, small flat grey header (name, class in grey as the menu trigger, bell opening the notifications dialog), white `rounded-t-3xl` main.
- The user checks the browser themself: give them the LAN URL, do not open a browser.
- Navigation trail (`lib/screen/nav-trail-store.ts`, `shell/nav-trail.ts`): a menu entry starts a trail, every other screen continues it, so a chat or lesson opened from a team page stays under that page (breadcrumb, lit menu entry, back button). The breadcrumb shows only on the team's menu groups. What only one tab offers goes in a `Toolbar` under the tabs, never in the page header.

## Feature map

Web (`src/web/features/`): `auth` (e-mailed code + link), `live` (per-person live channel), `onboarding`, `session` (viewer, settings, school data), `shell` (frame, nav), `home`, `requests` (ask for help), `inbox` (tutor's received requests), `lessons`, `groups`, `messages` (live chat over a Durable Object), `files`, `profile`, `push` (permission prompt, device subscription), `tutor` (subjects, availability, planning), `become-tutor` (profile and home offer), `tutor-offer` (chapter picker and availability grid, shared by `tutor` and the team's person file), `open-hours` (teachers' sessions students join by themselves), `agenda` (calendar feed and one-lesson .ics), `tutor-record` (hours given, printable attestation), `links` (entity links), `act-for` (the team acting as a person: picker, banner, switch), `team-booking` (the team's own forms: plan or change a lesson, assign or edit a request, group tutor, direct chat; `booking-warnings` lists the rules a booking gets past), and the team CMS in three menu parts. Suivi (whole team): `team` (dashboard, Activité and Échanges tabbed pages), `people` (group notifications are a bulk action of the directory), room planning. Établissement (staff + admin): `catalog` (programmes, chapters, classes, allowlist), `calendar` (years, holidays, bell schedule), `rooms` (rooms, openings, drag-and-drop planning). Administration (staff + admin): `admin` Réglages tabbed page, whose journal tab is admin only. Tabbed pages keep the open tab in `?onglet=`. A feature past 20 files splits into a subfolder of what changes together (`requests/form`, `open-hours/form`, `messages/conversation`, `messages/list`, `people/directory`, `team/dashboard`, `lessons/content`).

API (`src/api/features/`): one folder per domain; `live/` holds the `LiveChannel` Durable Object (one per person, tells open apps which query keys to re-read) and `requests/booking-desk.ts` the `BookingDesk` one (one per school, runs acceptances one at a time); every CMS endpoint lives under `team/` (`/api/team/...`; the team's own bookings in `team/booking/`), except rooms (`/api/rooms`). `scheduler/` runs on the 15-minute cron.

`src/web/lib/`: `screen/` (Page, PageTabs, Panel, Section, ActionRow, InfoHint, AutoHeight, StepFrame and SummaryList for step-by-step forms, status views, VirtualRows), `controls/` (ChoiceSelect for short fixed lists, ChoiceCombobox for long lists of names, Segmented, SearchInput, SortableList, DayNavigator for one-day views, SlotPicker for choosing periods week by week, ToggleRows for rows of toggle choices, ChapterToggles the one chapter selector, ChoiceCards for a choice that decides the rest of a form, FILTER_SELECT_CLASS), `calendar/` (lessonWhen and dayName: how a lesson's day and hours read), `download/` (downloadFile, toCsv for French Excel: `;`, BOM, formula-looking cells escaped), `use-optimistic-mutation.ts`, API client.

## Domain terms

- Heure / période: one bell-schedule slot (M1, M2…); lessons are booked on periods, never free times.
- Semaine A/B: alternating weeks from `firstWeekAOn`, holidays skipped.
- Équipe = staff + référents + admin; "administer" = staff + admin. The whole team edits everything it sees: person files, a tutor's chapters and dispos, a chapter's tutors, any group, open requests, message deletion. Only the admin hands out or takes back a team role (`canChangeRole`). Référents never see the school-data pages (`routes/_app/equipe/_gestion/`: programmes, classes, calendar, rooms, settings).
- Prof (`teacher` role): everything a tutor does (`canTutor`, `requireTutoring`, `TUTORING_ROLES`), plus Open Hours: a lesson with an `open_hours` row (places, message) and `open_hour_audiences` filters (levels, voies, classes, chapters; an empty kind lets everyone in). Teachers self-declare at onboarding and wait for the team; a teacher named by the team is active at once.
- Langues: a language is a subject (Anglais, Espagnol…); there is no separate language list.
- Rôles élève/tuteur come from the level and two feature switches (`roles-for-level.ts`). Flipping "Aide aux terminales" or "Tuteurs de première" rewrites the roles of everyone already signed up (`team/apply-feature-roles.ts`); turning terminales off cancels their open requests.
- Demande: `kind` is `lesson` (slots, accepted into a lesson) or `chat` (a question, no slot; the first tutor to answer claims it in the BookingDesk and a direct chat opens with the question as the student's first message).
- Exclusivité: the chosen tutor alone may accept for `exclusivityHours`.

## Traps

- Every store is in the EU jurisdiction (D1 `tutorat-db-eu`, R2 `tutorat-files` in `eu`): reach a Durable Object through `inEu(env.X).getByName(…)` (`api/lib/in-eu.ts`), never `env.X.get(…)`, or it runs outside the EU. Local workerd has no jurisdictions: `inEu` falls back only on that exact error.
- Agir pour (PLAN §3.12): the `X-Act-For` header (`?actFor=` on `/api/live`) makes `viewer` the person and `actor` the team member. A write while acting must be in `src/shared/team/act-for.ts` or it is refused; each one is journaled and told to the person. The team skips delays, dispos, exclusivity, seat limits and audiences (`isTeamActing(c)`), never a clash or a holiday (`team/booking/lesson-clash.ts`). Messages are never posted as someone else.

- `tsconfig.web.json` includes `worker-configuration.d.ts`, or `AppType` loses `Env` and responses type as `any`.
- `src/web/lib/composer-*.ts` and `lib/ui/**` are coss registry files: unlinted, keep their flat paths.
- iOS opens the notification prompt only from a tap and only in the installed app: `askPushPermission()` runs inside the click handler, before any await.
- Push messages carry no payload; `public/sw.js` fetches `/api/me/notifications/latest`.
- Sign-in mail carries a 6-digit code and a link: the installed app (iOS PWA) cannot read the cookies the link sets in the default browser, so it signs in with the code.
- Live topics are the first part of query keys (`src/shared/live.ts`); a new query family needs its topic there to update live.
- Sign-in takes the ENT identifiant (`monlyceeAddressSchema`, stored as `<identifiant>@monlycee.net`); the sent screen links to the ENT webmail.
- Mail goes through Reloop (`api/lib/mail.ts`, secret `RELOOP_API_KEY`, from `MAIL_FROM` on mail.tutorat.lenylvt.cc), never Cloudflare Email Service: monlycee.net rejects it (450, reverse hostname). With `DEV_SHOW_MAGIC_LINK=true` mail is only logged and the link shows on screen.
- D1 refuses a statement with more than 100 bound parameters; local SQLite accepts thousands, so dev never shows it. A list of ids that grows with use goes through `inList` (`api/lib/in-list.ts`, one JSON parameter), never `inArray`. A multi-row insert binds rows × columns, so a list that grows goes in slices that stay under 100.
- Route files import their `validateSearch` schema from its own file (`features/team/dashboard/dashboard-search`), never from the feature's `index.ts`: route configs sit in the entry chunk, and a barrel import there drags the whole feature into the sign-in page (measured 413 → 184 kB of preloaded JS).
- Notification links may carry a query string (`?onglet=`): the notifications dialog opens them with `navigate({ href })`.
- The query cache is saved in IndexedDB and put back before the first render (`app/persist-query-cache.ts`, dropped at each build): query keys never name the person, so `session/forget-previous-account.ts` empties the cache when the session changes account, and nothing is saved while acting for someone. Route loaders only `prefetchQuery` (not awaited); links preload on intent.
- Inside `db.batch`, D1 rows come back keyed by column name: alias a joined column that shares a name (`classes.name` vs `users.name`) or it overwrites the other.
- Nothing resolves an alert when its cause goes away (request taken, tutor validated): `team/open-alerts.ts` hides settled ones on read, so a new alert kind needs its check there.
