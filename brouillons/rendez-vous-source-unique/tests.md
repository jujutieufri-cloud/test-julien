# Tests à réussir avant toute mise en production

1. Un rendez-vous à 9h30 bloque 8h00 à 11h00 (exclus), pas 11h00 exactement.
2. Deux demandes sur le même créneau : la seconde est refusée.
3. Annulation d'un rendez-vous : le créneau redevient libre immédiatement.
4. Une cliente ne voit que ses propres rendez-vous.
5. Une demande anonyme ne peut pas passer son statut à `confirme`.
6. La migration ne perd aucun rendez-vous (comptage avant/après).
7. Les séances découverte restent limitées aux créneaux nouveaux clients.
