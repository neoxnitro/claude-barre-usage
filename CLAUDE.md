Ce dépôt est le mod Claude Code « barre-usage » (indicateur d'usage 5 h / semaine sous la zone de saisie).

Si l'utilisateur te demande de l'installer, suis la section « Instructions pour Claude » du README.md, étape par étape : vérifie la version, vérifie qu'il n'est pas déjà installé, installe-le en portée user avec `claude plugin install barre-usage --marketplace neoxnitro/claude-barre-usage`, contrôle avec `claude plugin list`, puis dis à l'utilisateur d'ouvrir une nouvelle session.

Pour une modification du mod : le code est dans `hooks/register.tsx` et le contrat d'état dans `types/index.d.ts`. Relance `claude plugin test .` et `claude plugin validate .` après chaque changement.
