# 03 — Communauté d'échange : la bourse

## L'idée

Une pièce qui dort chez toi peut vivre chez quelqu'un d'autre. Au lieu de la vendre, tu l'**échanges** : tu la proposes à la communauté, quelqu'un la prend, tu gagnes un **jeton de réclamation**, et ce jeton te permet de réclamer une pièce proposée par n'importe quel autre membre, quand tu veux.

> **1 habit fourni = 1 jeton = 1 habit à réclamer chez n'importe quel membre.**

Pourquoi des jetons plutôt qu'un troc direct « ma veste contre ton pull » : le troc direct exige que chacun veuille exactement ce que l'autre propose, au même moment. Souvent, deux personnes ne trouvent rien qui leur plaise chez l'autre, mais chez quelqu'un d'autre de la communauté. Le jeton fait le pont dans le temps : je donne à Léo aujourd'hui, et je réclame chez Sarah le jour où je trouve la bonne pièce. KidiTroc fonctionnait déjà avec des points d'échange en 2011.

## Ce que ça apporte au concept

- **Une quatrième sortie** pour les pièces dormantes, en plus de remettre en jeu, vendre et donner.
- **Zéro saisie à l'arrivée** : la pièce reçue entre dans le dressing du receveur avec sa fiche déjà remplie (photo, catégorie, taille, couleur, marque). C'est le lien avec notre promesse « Ton dressing se tient à jour tout seul ».
- **Moins d'achats neufs** : on renouvelle son dressing sans acheter.
- **Pas un réseau social** : pas de fil, pas de likes, pas d'abonnés. On garde l'élimination du fil d'inspiration (grille ERRC).

## Règles des jetons (décidées le 30 octobre 2026)

- **1 habit = 1 jeton**, quelle que soit la pièce : un manteau vaut autant qu'un t-shirt. Simple à expliquer, pas de négociation. Point à observer pendant les tests : voir `08-decisions-ouvertes.md`.
- **Le jeton est gagné à la remise confirmée** (QR code scanné), jamais à la mise en ligne. Cela empêche de gagner des jetons avec des annonces fictives.
- **Pas d'expiration** : un jeton reste valable jusqu'à ce que son propriétaire trouve la pièce qui lui plaît.
- **Jetons de bienvenue : 0.** On commence par donner une pièce. **Point à résoudre :** au lancement d'une nouvelle communauté, personne n'a de jeton, donc personne ne peut réclamer la première pièce. Le test WhatsApp (`mvp-whatsapp.md`) essaie 1 jeton de lancement à la première annonce validée. Voir la décision n° 6 de `08-decisions-ouvertes.md`.
- Quand je réclame une pièce, **1 jeton est bloqué**. S'il y a annulation, ou expiration de la réclamation (72 h sans rendez-vous), il m'est rendu. À la remise, il est dépensé.
- **Les jetons ne s'achètent pas et ne se convertissent pas en euros.** C'est ce qui distingue la bourse d'une place de marché. Points juridiques à faire vérifier (fiscalité, obligations des plateformes) : voir `08-decisions-ouvertes.md`. Ceci n'est pas un avis juridique.
- Solde = somme du registre des jetons (`token_ledger`). Aucune colonne « solde » modifiable directement.

## Business model du 26 novembre 2026 (décisions des 24 et 26 novembre)

Les règles du 30 octobre restent valables, avec ces ajouts. Toutes les valeurs sont des constantes de `src/domain/tokens.ts`.

### Réclamation du mois et abonnement

- **Sans abonnement : 1 réclamation par mois calendaire** (`FREE_CLAIMS_PER_MONTH = 1`, à tester avec 2 ou 3). Elle **coûte quand même 1 jeton**.
- Le quota est **compté à la réservation**. Il est **rendu avec le jeton** si la réservation est annulée ou expire (72 h sans rendez-vous). Il revient le 1er du mois suivant.
- **Avec abonnement : plus de plafond mensuel.** La limite de 3 réservations en cours reste.
- **L'abonnement ne donne et ne vend jamais de jetons.** Aucun achat de jetons, nulle part. Aucun prix n'est affiché : l'écran Abonnement de la démo mesure l'intérêt avec la liste d'attente.
- Avantages de l'abonnement, indépendants des jetons : réclamer sans plafond mensuel, Looks complet (dans la démo, autant de propositions que voulu ; le conseil selon la météo est annoncé « bientôt »), la vue Carte du Cercle, et les alertes de nouvelles pièces à ma taille.
- Sans abonnement : Looks fait **1 proposition par jour**, et la Bourse s'ouvre sur la vue **Liste**, qui garde les distances par quartier.
- **Donner reste illimité et gratuit.** L'Armoire reste **sans limite de pièces**. **Même règle partout**, sans condition de zone ni de densité.
- Ordre des refus à la réservation : âge, propre annonce, 3 réservations en cours, **jetons**, puis **quota du mois**. Sans jeton, on parle du jeton et pas de l'abonnement, qui n'en donnerait pas.

### Jeton bonus de numérisation (le gel est « à confirmer »)

- **1 seul jeton**, quand l'Armoire atteint **35 pièces valides** (`SCAN_MILESTONE`, à comparer avec 25 et 50), **une seule fois par compte** (motif de registre `scan_milestone`).
- C'est la **seule exception** à la règle « jeton gagné uniquement à la remise confirmée ».
- Il est crédité à 35 pièces, mais **utilisable seulement après la première pièce valide publiée** à l'échange. Si cette pièce est retirée dans les **7 jours** (`BONUS_REFREEZE_DAYS`), le jeton est de nouveau gelé. L'état « gelé » et sa raison sont affichés dans le Cercle.
- Si le bonus a déjà été dépensé puis regelé, le gel porte sur le prochain jeton disponible.
- Pièce **valide** = distincte, avec photo, catégorie et couleur. Dans la démo, les doublons sont repérés par nom, catégorie et couleur (`isDistinctValidPiece`, dans `src/domain/scan.ts`). La vraie comparaison des photos par IA sera faite côté serveur.
- Un deuxième palier, à **50 pièces**, ouvre le bilan de l'armoire, sans jeton.
- « Ton armoire dormante vaut X jetons » est une **valeur potentielle** : rien n'est gagné avant la remise.

### Barème 1 / 2 / 3 : non validé

- `TOKENS_PER_GARMENT = 1` reste la règle.
- La fonction `tokenCostOf(pièce)` renvoie toujours 1 : elle est prête pour un barème léger / standard / premium si l'équipe le valide.
- La mise en avant payante d'une pièce n'est pas implémentée, et la livraison par casiers ou transporteur est hors périmètre.

### Partenaires (B2B2C)

- Un **code d'accès** d'établissement fait entrer le membre dans le **cercle privé** de l'établissement. La **licence annuelle**, à **prix fixe selon la taille de l'établissement**, couvre tous les membres : **pas de quota, pas d'abonnement individuel**, et les mêmes avantages que l'abonnement. Aucun montant n'est affiché : le barème n'existe pas encore.
- Les annonces du cercle n'apparaissent dans la Bourse que pour ses membres, avec l'étiquette du cercle.
- Lieu de rendez-vous suggéré : le **point d'échange de l'établissement**. Pas d'intégration Mondial Relay.
- **Tableau de bord RSE** pour le référent : nombre d'échanges, pièces remises en circulation, membres actifs, évolution par mois, taux de membres actifs. **Chiffres agrégés seulement**, jamais de donnée individuelle. **Pas d'équivalent en kg ni en CO₂** tant que les coefficients sourcés (ADEME, Base Empreinte) ne sont pas fournis.

### Ce qui est simulé dans la démo et ce qui sera fait côté serveur

| Dans la démo (`src/data/localSwaps.ts`, `src/data/local.ts`) | Côté serveur (fonctions RPC Supabase, étape 4) |
|---|---|
| Quota du mois calculé à partir des réservations de l'utilisateur, rendu à l'annulation ou à l'expiration | Même règle dans `reserve_listing`, en transaction, avec le mois calendaire du fuseau de l'utilisateur |
| Abonnement : un simple booléen basculé dans le panneau de démo, **sans paiement** | Statut d'abonnement venu du prestataire de paiement, jamais modifiable depuis le client |
| Jeton bonus : crédité au 35e ajout, gelé ou dégelé à la publication ou au retrait | Écriture `scan_milestone` unique par compte (contrainte d'unicité) et gel tenu par le serveur |
| Pièce valide : photo **simulée**, doublons repérés par nom, catégorie et couleur | Photo réelle dans le bucket privé, comparaison des photos par IA |
| Code partenaire : un code d'exemple (`CAMPUS-DEMO`) dans les données fictives | Codes et licences dans une table des établissements, vérifiés côté serveur, avec limitation des essais |
| Tableau de bord RSE : chiffres **inventés** pour la maquette | Agrégats calculés côté serveur, sans accès aux données individuelles |
| Temps : « Avancer d'un jour » et « Avancer d'un mois » | Horloge du serveur |

Côté client, les fonctions de `src/domain/tokens.ts` servent seulement à afficher et à pré-vérifier : on ne s'y fie jamais pour autoriser.

## Parcours

### A. Proposer une pièce à l'échange
Points d'entrée : bouton « Échanger » sur une pièce dormante (À sortir) ou depuis la fiche d'une pièce (Dressing).

1. Écran « Proposer à l'échange », prérempli depuis la fiche : photo, nom, catégorie, taille, couleur. Le membre ajoute l'**état** (neuf avec étiquette, très bon, bon, satisfaisant) et, s'il veut, une phrase.
2. Il choisit la **visibilité** : sa ville, ou un cercle privé (amis, promo, entreprise).
3. Il coche deux engagements : « La pièce est propre » et « J'ai signalé les défauts ».
4. L'annonce est publiée. Dans son dressing, la pièce reste active avec la puce « Proposée à l'échange ».

### B. Trouver et réserver une pièce
1. Onglet **Carte** (accueil) : une **carte de proximité** montre, par quartier, les personnes et les pièces disponibles autour de moi. Une pastille par quartier indique le nombre de pièces ; un appui ouvre le détail des personnes et de leurs pièces ; une vue **Liste** montre les mêmes pièces en grille. Filtres : le rayon (visible), et dans une feuille « Filtres » la catégorie et **mes tailles**.
   - La carte du simulateur est une **illustration** des quartiers de Clermont-Ferrand, pas une vraie carte : une carte réelle (fonds de carte OpenStreetMap) demanderait de charger des tuiles chez un tiers et d'y envoyer le quartier à chaque affichage ; à arbitrer avec la règle de vie privée avant de la brancher.
   - **Près de chez toi** : filtre par distance autour de **mon quartier** (1 km, 3 km par défaut, 5 km, toute la ville), annonces triées de la plus proche à la plus lointaine. La distance est calculée **entre centres de quartiers** et arrondie au demi-kilomètre : l'appli ne connaît jamais la position exacte ni l'adresse (CLAUDE.md, règle 5). Dans le simulateur, les positions des quartiers de Clermont-Ferrand sont des ordres de grandeur d'exemple ; à l'étape 4, une table `neighborhoods` (ville, nom, centre approximatif) les remplacera.
2. Fiche d'une annonce : photos, état, taille, ville et quartier du membre (jamais l'adresse), note du membre, nombre d'échanges réussis.
3. « Réclamer cette pièce » → réservation. 1 jeton est bloqué. L'annonce passe « réservée » et disparaît de la bourse.
4. Limites : 3 réservations en cours maximum par membre ; une réservation expire après **72 heures** sans rendez-vous fixé.

### C. Se mettre d'accord et se rencontrer
1. Échange en cours : messagerie courte entre les deux membres, liée à l'échange (pas de messagerie libre).
2. Rendez-vous : on propose un créneau et un **lieu public** dans une liste suggérée (campus, tiers-lieu, café partenaire, association). Pas d'adresse personnelle demandée par l'appli.
3. Rappel la veille.

### D. Confirmer la remise
1. Sur place, le receveur scanne le **QR code** affiché par le donneur (ou, à défaut, les deux appuient sur « Remise faite »).
2. Une fonction serveur `complete_swap` fait tout en une transaction :
   - dépense le jeton bloqué du receveur et donne 1 jeton au donneur ;
   - passe la pièce du donneur au statut `swapped_out` ;
   - crée une copie de la fiche dans le dressing du receveur (`source = swap`, `origin_garment_id` = pièce d'origine) ;
   - clôt l'annonce.
3. Chacun laisse un **avis** (1 à 5, commentaire facultatif).
4. Le receveur voit sa nouvelle pièce dans Dressing, et elle peut être proposée dans la tenue du jour dès le lendemain.

### E. Problèmes
- **Annulation** avant la remise : jeton rendu, annonce remise en ligne.
- **Absence au rendez-vous** : l'autre membre la signale ; après 2 absences, la réservation est suspendue 7 jours.
- **Pièce non conforme** : refus à la remise (rien n'est transféré) ou signalement dans les 48 h.
- **Signaler / bloquer** un membre ou une annonce, depuis toutes les fiches.

## Cercles

- **Ville** : visibilité par défaut, tous les membres d'une même ville.
- **Cercle privé** : créé par un membre, rejoint avec un code d'invitation (amis, promo, colocation, entreprise). Utile pour un premier test à Clermont-Ferrand sur le campus.
- **Cercle d'établissement partenaire** : rejoint avec le code d'accès de l'école ou de l'entreprise (voir plus haut).
- Plus tard : **événements de troc** organisés avec des associations (trocantes, « free troc parties ») ; les annonces d'un événement sont réservées aux participants.

## Confiance et sécurité

- E-mail vérifié obligatoire pour la bourse.
- **18 ans et plus** pour la bourse dans le MVP (les rencontres en personne entre inconnus posent un risque pour des mineurs). La cible inclut les 15-17 ans : décision à prendre (voir `08-decisions-ouvertes.md`).
- Localisation : ville et quartier saisis par le membre, jamais de GPS précis.
- Photos des annonces visibles des seuls membres connectés ; photos du dressing toujours privées.
- Profil public minimal : pseudo, ville, note, nombre d'échanges, date d'inscription.
- Modération : file des signalements visible par un compte administrateur.
- Règles de la communauté affichées avant la première annonce (propre, honnête sur l'état, rendez-vous en lieu public, respect).

## Mesures à suivre

- Pièces remises en circulation par l'échange (par mois).
- Part des pièces dormantes sorties par l'échange, la vente ou le don.
- Délai moyen entre la réservation et la remise.
- Taux d'annulation et d'absence.
- Note moyenne des échanges.
- Événements de mesure de la démo (`src/app/track.ts`, Umami, sans donnée personnelle) : `quota_reached`, `subscription_view`, `subscription_click`, `waitlist_click`, `scan_milestone_reached`, `bonus_first_listing`, `partner_code_entered`, `onboarding_done`.

## Écrans à ajouter au prototype

1. Barre d'onglets de la maquette du 26 novembre : **Accueil**, **Armoire**, **Scanner** (au centre), **Looks**, **Cercle**. Le Cercle regroupe les jetons (disponibles, bloqués, bonus, réclamation du mois), la Bourse (Liste pour tous, Carte avec l'abonnement), **En cours** et **Annonces**.
2. Proposer à l'échange (formulaire prérempli).
3. Fiche d'une annonce.
4. Échange en cours : état, messagerie, rendez-vous, QR code, bouton de confirmation.
5. Avis après échange.
6. Profil public d'un membre.
7. Règles de la communauté (affichées une fois).
8. Accueil guidé au premier lancement (`/bienvenue`) : la règle des jetons, la jauge de numérisation avec le jeton bonus, Looks (une tenue chaque jour autour d'une pièce oubliée), puis le code de l'établissement. Vu une fois par appareil ; « Revoir l'accueil guidé » dans le panneau de démo (visible avec `?presentation` dans l'adresse).
