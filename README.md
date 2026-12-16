# barre-usage : l'usage Claude sous la zone de saisie

Un mod pour **Claude Code** (app desktop et terminal) qui affiche en permanence ce que tu as consommé de ton forfait Claude :

```
5h ◔ 18% │ W ◔ 9%
```

- **5h** : la limite glissante de 5 heures. **W** : la limite de la semaine (tous modèles).
- L'anneau (○ ◔ ◑ ◕ ●) et le pourcentage indiquent la part **utilisée**.
- **Un clic** sur l'indicateur (app desktop) ouvre un popup avec, pour chaque limite, une jauge, le pourcentage utilisé et le temps avant réinitialisation (« Réinit. dans 2 h 48 »). Un second clic, ou l'envoi d'un message, le referme.
- Dans un terminal, le même texte s'ajoute à droite du pied de la saisie (sans popup).

**Coût en tokens : aucun.** Le mod n'appelle jamais le modèle et n'ajoute rien au contexte (`claude plugin details barre-usage` affiche « Always-on: ~0 tok »). Il lit les chiffres d'usage que Claude Code reçoit déjà avec chaque réponse.

Prérequis : un abonnement Claude (Pro, Max…). Avec une clé API, il n'y a pas de limites 5 h / semaine à afficher.

## Installation

Il faut une version récente de Claude Code (testé avec la **2.1.347**). Vérifie avec `claude --version` et mets à jour avec `claude update` si besoin.

Depuis un terminal (PowerShell, bash…) :

```
claude plugin install barre-usage --marketplace neoxnitro/claude-barre-usage
```

Ou à l'invite d'une session Claude Code dans un terminal :

```
/plugin install barre-usage --marketplace neoxnitro/claude-barre-usage
```

Réponds `y` à « Add marketplace? », puis Entrée pour garder la portée **user** (toutes tes sessions).

Dans l'app desktop, où `/plugin` ne fonctionne pas : clique sur **+** à côté de la zone de saisie, puis **Plugins**, **Add marketplace** avec `neoxnitro/claude-barre-usage`, puis **Add plugin**.

Ensuite, **ouvre une nouvelle session** : l'indicateur apparaît sous la saisie, à côté du nom du modèle. Il affiche « 5h … │ W … » jusqu'à la première réponse de Claude, le temps de recevoir les chiffres.

### Mettre à jour / désinstaller

```
claude plugin marketplace update claude-barre-usage
claude plugin update barre-usage@claude-barre-usage
```

```
claude plugin uninstall barre-usage@claude-barre-usage
```

## Instructions pour Claude

Si un utilisateur te donne ce dépôt en te demandant de l'installer, voici exactement quoi faire.

1. **Vérifie la version.** Lance `claude --version`. En dessous de 2.1.347, propose `claude update` avant de continuer : une version plus ancienne peut ne pas charger ce type de mod (un module de hooks `hooks/register.tsx`).
2. **Vérifie qu'il n'est pas déjà là.** Lance `claude plugin list`. Si `barre-usage` y figure déjà (via `@skills-dir`, `@inline` ou une marketplace), arrête-toi et dis-le : deux copies du même nom entrent en conflit.
3. **Installe pour toutes les sessions** (portée user) :
   ```
   claude plugin install barre-usage --marketplace neoxnitro/claude-barre-usage
   ```
   Si la commande demande une confirmation pour ajouter la marketplace, fais-la valider par l'utilisateur. N'utilise pas `--scope project` ni `--scope local` : l'indicateur concerne le compte, pas un projet.
   *Solution de repli*, si l'installation par marketplace échoue : clone le dépôt et copie son contenu, **sans le dossier `.git`**, dans `~/.claude/skills/barre-usage/` (sous Windows : `%USERPROFILE%\.claude\skills\barre-usage\`). Claude Code le charge alors automatiquement comme `barre-usage@skills-dir`. N'utilise jamais les deux méthodes à la fois.
4. **Vérifie** : `claude plugin list` doit montrer `barre-usage` comme activé (enabled ou loaded). `claude plugin validate <dossier du plugin>` doit finir par « Validation passed ». Les avertissements sur l'auteur, l'icône ou le README de l'annuaire de plugins peuvent être ignorés.
5. **Explique à l'utilisateur** qu'il doit ouvrir une nouvelle session (les sessions déjà ouvertes ne chargent pas le mod), où regarder (à droite sous la zone de saisie, près du nom du modèle) et comment ouvrir le détail (un clic). Précise que le mod ne consomme aucun token.

Ne modifie pas le code du mod pour l'installer. Il ne demande ni clé, ni configuration, ni accès réseau.

## Comment ça marche

Tout est dans `hooks/register.tsx` (API des mods Claude Code) :

- `session.measure` et `$.session.usage()` récupèrent les limites `five_hour` et `seven_day` reçues avec chaque réponse. Elles sont gardées dans `$.store`, pour que les autres sessions et une nouvelle session les affichent tout de suite.
- `ui.render` sur `SessionMode` dessine l'indicateur à droite du pied de la saisie. Dans l'app desktop, cet emplacement n'accepte que du texte et des boutons sur une ligne, d'où les anneaux en caractères.
- `ui.render` sur `BesidePrompt` dessine le popup, une boîte flottante ancrée au-dessus de la saisie qui ne décale rien.
- Un minuteur d'une minute met à jour les comptes à rebours.

Tests : `claude plugin test .`. Validation : `claude plugin validate .`.

## Licence

MIT, voir [LICENSE](LICENSE).
