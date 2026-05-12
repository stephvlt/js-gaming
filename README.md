# Zeta Expedition : Beyond Infinity

Shoot'em up vertical développé en JavaScript avec Phaser 3, dans le cadre d'un projet scolaire.

Embarquez à bord du vaisseau, traversez 4 zones de combat de plus en plus hostiles et affrontez le boss final pour conclure l'expédition.

🎮 **Jouer en ligne :** [js-gaming.vercel.app](https://js-gaming.vercel.app)

## Stack technique

- **Phaser 3.90** — moteur de jeu 2D (scènes, physique Arcade, particules, audio).
- **Vite 7** — bundler / dev server (hot reload, build optimisé).
- **JavaScript moderne (ESM)** — code organisé en modules dans `src/`.
- **localStorage** — persistance des scores, du pseudo et des réglages audio.

Le choix de Phaser s'est imposé pour la richesse de son API (scènes, groupes physiques, gestion clavier/audio) qui couvre directement les besoins d'un shoot'em up. Vite a été retenu pour sa rapidité de démarrage et la simplicité de sa configuration ESM.

## Installation

Prérequis : **Node.js 18+** et **npm**.

```bash
cd js-gaming
npm install
npm run dev
```

Le serveur démarre sur `http://localhost:5173` (ou le port indiqué par Vite). Le hot reload est actif.

## Commandes du jeu

| Touche | Action |
|--------|--------|
| ← → ↑ ↓ | Déplacer le vaisseau |
| Espace | Tirer |
| Échap | Mettre en pause / revenir au menu |
| G | Activation du Godmode (si vous voulez juste aller à la fin du jeu très facilement) (debug) |
| V | Déclencher la victoire (debug) |
| H | Afficher l'aide en jeu |
| Entrée | Valider une sélection / saisie de pseudo |

## Règles

- Le jeu est découpé en **4 parties**. Chaque partie contient plusieurs vagues d'ennemis, suivies d'un combat de boss.
- Trois types d'ennemis : basique (10 pts), résistant (30 pts), mini-boss (150 pts). Boss final : 500 pts.
- Les ennemis lâchent ponctuellement des **bonus** (cadence de tir accélérée, gel temporaire des ennemis, régénération des coeurs).
- À la mort comme à la victoire, le joueur peut saisir un pseudo, son score est sauvegardé dans le **classement** consultable depuis le menu principal.
- Le meilleur score est conservé localement et affiché en jeu.

## Architecture du projet

```
js-gaming/
├── public/assets/        ressources (images, audio)
├── src/
│   ├── main.js           point d'entrée Phaser (config, scènes)
│   ├── scenes/           MenuScene, GameScene, GameOverScene,
│   │                     EndgameScene, LeaderboardScene, SettingsScene…
│   └── utils/            Player, Enemy, WaveManager, PowerUp,
│                         KeyboardNavigation, Buttons, NameInput,
│                         ScoreStorage…
├── index.html
└── package.json
```

Chaque scène gère son propre cycle de vie (`init`/`create`/`update`/`shutdown`) et libère ses ressources pour éviter les fuites lors des redémarrages.