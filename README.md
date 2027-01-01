# Shinobi · Idle Chronicles

RPG idle tactique shinobi développé avec **React 19**, **Vite**, **Tailwind CSS v4**, **TypeScript** et **Firebase** (Auth + Firestore).

## Fonctionnalités principales

- **Aventure & combats tactiques** : écran de combat théâtre épuré avec console discrète en dessous, 5 décors d’arène en rotation (Forêt, Sanctuaire du crépuscule, Pont de la Lune, Sanctuaire Volcanique, Sommet de Givre), 4 portraits ennemis illustrés (Renégat, Assassin, Seigneur Oni, Shinobi Doré), réactions élémentaires, modificateurs météo par élément, auto-jutsu intelligent, mode Zen et amélioration rapide de l’escouade en un clic.
- **Introduction cinématique** : logo animé chorégraphié, 3 bandes sonores rythmées synthétisées en Web Audio et effets sonores synchronisés.
- **Collection, Bestiaire & progression** : 12 shinobis avec portraits, raretés (`SR` / `SSR` / `UR`), transcendance (`Ⅰ–Ⅴ`), arbres de talents, liens de duos, passif de capitaine unique, comparateur côte à côte et **Bestiaire illustré** (onglet Héros) avec paliers et bonus passifs permanents de puissance.
- **Systèmes avancés** : Forge & fusion d’équipement (+1 à +5 avec bonus de set), arbre de maîtrise élémentaire global du clan, marchand itinérant quotidien, boutique saisonnière, alchimie & serre, passe de saison à 10 paliers, mode Survie infini, Tour des Ombres, raid hebdomadaire, expéditions, chroniques narratives et prestige.
- **Invocations, confort & accessibilité** : 3 sanctuaires (`×1` / `×10`) avec historique compact des derniers tirages, synthèse des bonus actifs cumulés, ambiances saisonnières et carillons japonais, 4 thèmes visuels, ainsi que des options de **texte agrandi** et de **contraste renforcé**.
- **Sauvegarde hybride** : sauvegarde locale automatique + export/import `.json` + synchronisation cloud Firebase fiabilisée (reprise réseau automatique, gestion claire des erreurs, avatar et statut de sync en direct).

## Démarrage local

```bash
npm install
npm run dev
```

Application disponible sur `http://localhost:3000`.

### Scripts utiles

- `npm run dev` — serveur de développement Vite (port `3000`)
- `npm run build` — build de production dans `dist/`
- `npm run preview` — aperçu local du build de production
- `npm run lint` — vérification TypeScript (`tsc --noEmit`)

## Import dans Lovable depuis GitHub

1. Synchronisez ce projet vers votre dépôt GitHub (bouton **GitHub** dans AI Studio).
2. Dans **Lovable**, importez le dépôt GitHub existant (projet **React + Vite + Tailwind + TypeScript**).
3. Aucune clé secrète serveur n’est requise pour lancer le frontend : l’application démarre immédiatement en mode invité / sauvegarde locale.
4. *(Optionnel — Firebase Auth & Cloud Sync)* : si vous utilisez la connexion utilisateur ou le classement cloud sur `https://idlechronicles.com/` (ou un domaine `*.lovable.app`), ajoutez `idlechronicles.com` (et `www.idlechronicles.com` si utilisé) dans **Firebase Console → Authentication → Settings → Authorized domains**.
5. Si vous déployez votre propre projet Firebase, remplacez `firebase-applet-config.json` par votre configuration Web Firebase et déployez `firestore.rules`.

## Domaine de production (`https://idlechronicles.com/`)

- Les balises `canonical`, OpenGraph (`og:url`, `og:image`), Twitter Card, Schema.org (`VideoGame`), `public/robots.txt` et `public/sitemap.xml` sont configurées pour **`https://idlechronicles.com/`**.
- Dans votre hébergeur (Lovable / Vercel / Cloudflare), connectez `idlechronicles.com` et redirigez `www.idlechronicles.com` vers `https://idlechronicles.com/`.

## Structure rapide

- `src/App.tsx` — shell principal, navigation et boucle de jeu
- `src/components/` — composants UI, panneaux de gameplay, intro cinématique et effets visuels
- `src/lib/` — logique métier, persistance locale, actions de jeu, audio Web Audio et sync Firebase
- `src/assets/` & `public/assets/` — illustrations et médias intégrés
- `firestore.rules` & `firebase-blueprint.json` — règles de sécurité et schéma Firestore
