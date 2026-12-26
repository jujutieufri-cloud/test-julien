# BROUILLON — Protéger les familles de La Clairière

Statut : brouillon, NON publié.

## Le problème
Les règles actuelles donnent à toute session connectée le droit de LIRE LA LISTE de toutes les familles et de tous les liens de partage. Ce sont des données sur des enfants.

## Le changement
Remplacer les deux blocs `familles` et `coachLinks` (en fin de fichier de règles) par ceux de `regles-brouillon.txt`.
- L'application ouvre toujours une famille PAR SON IDENTIFIANT (get, set, onSnapshot). Vérifié dans le code : aucune requête sur la collection entière.
- Donc : lecture, écriture et modification par identifiant seulement. La liste est refusée.

## Limite honnête
Une personne qui connaît l'identifiant d'une famille peut encore la lire. Le fermer complètement demande que chaque famille soit rattachée à son propriétaire : c'est une étape plus lourde, à faire ensuite.

## Procédure (à faire par vous)
1. Copier le fichier de règles complet actuel (le sauvegarder dans une note).
2. Dans le Rules Playground, tester : lecture d'une famille par son identifiant = autorisée ; liste de la collection familles = refusée ; même chose pour coachLinks.
3. Tester l'application La Clairière (ouvrir une famille, enregistrer une modification).
4. Si tout passe : publier. Si l'application casse : remettre l'ancien bloc.
