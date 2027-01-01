# GitHub Copilot Instructions — Shinobi · Idle Chronicles

## Aperçu du projet
- **Application** : RPG idle tactique shinobi en **français** (domaine de production : `https://idlechronicles.com/`).
- **Stack** : React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), TypeScript, Firebase (Auth + Firestore optionnels avec mode invité / sauvegarde locale).
- **Scripts** :
  - `npm run dev` — serveur Vite sur le port `3000`
  - `npm run lint` — vérification TypeScript (`tsc --noEmit`)
  - `npm run build` — build de production dans `dist/`

## Conventions strictes
1. **Langue** : Tout le texte visible par l’utilisateur doit rester en **français** soigné.
2. **TypeScript** : Respecter les imports `@/...` (alias racine configuré dans `vite.config.ts` et `tsconfig.json`). Ne pas assigner `undefined` aux propriétés optionnelles (`exactOptionalPropertyTypes`).
3. **UI & Accessibilité** :
   - Ne jamais utiliser `window.alert`, `window.confirm` ou `window.open`.
   - Préserver le mode calme `[data-fx="calm"]`, le mode performance `.is-perf-mode`, les modes d’accessibilité `.is-large-text` et `.is-high-contrast` sur `.game-shell`, et `@media (prefers-reduced-motion: reduce)`.
   - Garder l’écran de combat théâtre épuré (`.battle-shell > .battle.battle-theater-stage + .battle-deck`), sans réintroduire les modales envahissantes d’accomplissement (utiliser `setNotice(...)` en notification discrète).
   - Ajouter les nouveaux styles dans `src/index.css` (actuellement jusqu’à la Section 34) ou avec les classes Tailwind v4 existantes (pas de fichiers CSS séparés par composant).
4. **Architecture & état** :
   - `src/App.tsx` — shell principal, navigation, boucle de combat théâtre, rotation de **5 arènes** (`% 5` : Forêt, Sanctuaire du crépuscule, Pont de la Lune, Sanctuaire Volcanique, Sommet de Givre), 4 portraits ennemis illustrés, amélioration rapide de l’escouade en 1 clic (`handleQuickUpgradeSquad`), et câblage des panneaux.
   - `src/components/` — panneaux modulaires (intro cinématique `CinematicIntro.tsx`, Bestiaire illustré `bestiary-panel.tsx`, modale des bonus actifs `active-bonuses-modal.tsx`, sanctuaires `summon-shrines.tsx`, `ninja-hub.tsx` avec options d’accessibilité, `auth-dialog.tsx`, `auth-provider.tsx`, forge, survie, raid, passe de saison, maîtrise élémentaire, etc.).
   - `src/lib/game-actions.ts` — actions et réducteurs typés avec validation `zod` (toute dépense ou gain de ressource doit passer par `act(...)`).
   - `src/lib/` — logique métier et persistance `localStorage` par fonctionnalité (ex. `bestiary.ts` clé `shinobi-bestiary-v1`, `arena-weather.ts` avec `elementMods` et `getWeatherElementMod`, `cloud-sync.ts` avec `normalizeStateForCloud` et `clearCloudSyncCache`, `elemental-mastery.ts`, `summon-history.ts`, `formations.ts`, `bonds.ts`, `season-pass.ts`, `intro-audio.ts`).
   - `src/hooks/use-game-progress.ts` — persistance hybride locale + cloud (gestion de `lastSyncError`, `isSyncing`, `activeSyncPromiseRef`, reprise auto sur l’événement `online` et messages FR via `describeCloudError`).
   - `src/assets/images/` — imports statiques ES (`@/src/assets/images/...`) pour les 4 portraits ennemis (`enemy_*.jpg`) et les arènes (`arena_*.jpg`, `battle_arena_twilight_*.jpg`). Ne pas supprimer le plugin `copy-unbundled-src-assets` dans `vite.config.ts`.
5. **Firebase & Sécurité** :
   - Ne jamais committer de secrets serveur ou de fichiers `.env` contenant de vraies clés.
   - Dans `src/components/auth-provider.tsx`, ne **jamais** spreader l’objet Firebase `User` (`{ ...user }` détruit son prototype) : conserver `auth.currentUser` et forcer le rendu via un compteur `revision`.
   - Si `firestore.rules` change, maintenir le principe du moindre privilège.
   - Le frontend doit fonctionner hors-ligne / en mode invité sans erreur si Firebase n’est pas connecté.

## Avant de proposer une PR
- Exécuter `npm run lint` et `npm run build` et s’assurer qu’aucune erreur TypeScript ou Vite n’est introduite.
- Limiter les changements aux fichiers nécessaires pour la tâche demandée (éviter les refactorisations globales non demandées).
