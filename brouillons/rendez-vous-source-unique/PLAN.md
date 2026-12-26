# BROUILLON — Une seule source de vérité pour les rendez-vous

Statut : brouillon. Rien n'est en production.

## 1. Objectif
Un rendez-vous = un document. Le site, l'espace client et CoachingStudio lisent ce même document.
Les créneaux occupés se calculent directement (plus de recalcul manuel ni de nettoyage).

## 2. Modèle de données
Collection `rendezVous/{id}` :
- `clientId` : vide pour une séance découverte demandée sur le site (avant conversion)
- `date` (AAAA-MM-JJ), `heure` (HH:MM)
- `type` : `decouverte` | `seance` | `bloc-coach`
- `statut` : `demande` | `confirme` | `annule` | `passe`
- `origine` : `site` | `espace` | `coach`
- `prenom`, `nom`, `email`, `tel`, `motif` (demandes sans fiche)
- `creeLe`, `modifieLe`

Règle : un créneau est occupé si un rendez-vous non annulé commence à moins de 90 minutes de lui.

## 3. Ce qui disparaît (après validation)
- `bookedSlots` → calcul à partir de `rendezVous`
- `rdvRequests` → `rendezVous` au statut `demande`
- `sessions` et historique dans la fiche → requêtes sur `rendezVous`
- Bouton « Recalculer et enregistrer » → sans objet

## 4. Migration (hors heures de réservation)
1. Exporter une copie complète (JSON) de clients, sessions, bookedSlots, rdvRequests.
2. Créer `rendezVous` à partir des séances futures et passées, en dédupliquant avec bookedSlots.
3. Vérifier : autant de rendez-vous réels que de séances connues.
4. Ne rien supprimer : anciennes collections en lecture seule pendant deux semaines.

## 5. Règles de sécurité (à tester avant publication)
- Lecture publique : disponibilité seulement, jamais les noms.
- Demande : anonyme, champs limités, statut forcé à `demande`.
- Passage à `confirme` ou `annule` : coach uniquement.
- Client lié : lecture de ses rendez-vous, aucune écriture hors demande de changement.

## 6. Changements par application
- Site : lit les rendez-vous occupés, applique la règle des 1h30, crée une demande.
- Espace client : affiche ses rendez-vous, calcule les créneaux libres, crée une demande de changement.
- CoachingStudio : liste des demandes, confirmation, annulation, création d'un rendez-vous coach.

## 7. Déploiement
1. Brouillon complet sur le banc de test, données fictives.
2. Tests : chevauchement 1h30, double réservation, annulation qui libère le créneau, espace client sans conflit.
3. Migration en lecture seule, contrôle manuel de quelques fiches.
4. Basculement une application à la fois : CoachingStudio, puis site, puis espace client.
5. Retour arrière prévu à chaque étape (étiquette Git, anciennes collections conservées).

## 8. Points à valider
- Garder la liaison Google Agenda dans cette version, ou plus tard ?
- Conversion automatique d'une séance découverte en fiche cliente après confirmation ?
- Durée de conservation des demandes refusées ?

## 9. Hors périmètre sans accord
- Aucune publication de règles, aucune mise en ligne, aucune suppression de données réelles.
