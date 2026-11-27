# 08 — Décisions ouvertes

À trancher en équipe. Le développement avance avec la valeur par défaut indiquée, facile à changer ensuite.

| # | Question | Valeur par défaut dans le code | Pourquoi c'est important |
|---|---|---|---|
| 1 | **Nom de l'application.** Le README du dépôt parlait de « Vestiaire » | **« DeepIN Armour »**, issu de la charte graphique de l'équipe (novembre 2026) ; « e-mirror » reste le nom de code du dépôt | À vérifier avant toute diffusion : disponibilité sur la base de l'INPI (marques proches : « Vestiaire Collective », « Armour »), et nom de domaine. La majuscule de « IN » fait partie du logo |
| 2 | Miroir : option A (appli d'abord), B (miroir d'abord) ou C (capteurs d'abord) | A, avec un « mode miroir » simulé pour la démo | Change le budget et le pitch |
| 3 | **Bourse ouverte aux 15-17 ans ?** | Non : 18 ans et plus | Rencontres en personne entre inconnus ; la cible du projet inclut des ados |
| 4 | Jetons seuls, ou aussi troc direct 1 contre 1 | Jetons seuls | Le troc direct ajoute de la négociation et de la complexité |
| 5 | ~~Barème par catégorie~~ **Tranché le 30 octobre 2026** : 1 habit fourni = 1 jeton = 1 habit à réclamer, donné à la remise, sans expiration | Voir `03-communaute-echange.md` | Simple à expliquer, pas de négociation |
| 6 | ~~Jeton de lancement~~ **Tranché le 26 novembre 2026** : 0 jeton de bienvenue, mais 1 jeton bonus de numérisation à 35 pièces valides, une fois par compte | Voir `03-communaute-echange.md` | Donne un premier jeton sans annonce fictive possible : il ne sert qu'après une vraie pièce publiée |
| 7 | Remise en main propre seulement, ou envoi postal | Main propre, lieux publics | L'envoi coûte de l'argent : qui paie ? |
| 8 | Seuil de dormance par défaut | 180 jours | L'ADEME utilise « plus de 3 mois et portée deux fois au plus » (diapositive 7) |
| 9 | Durées de lavage par catégorie | 3 / 4 / 3 jours | À ajuster après les tests |
| 10 | Cadre juridique des jetons | Non convertibles, non achetables | Faire vérifier par un enseignant en droit ou un juriste : fiscalité des échanges entre particuliers, obligations des plateformes (dont la directive européenne DAC7 sur les déclarations des plateformes). **Deux questions pour le juriste, jamais affichées dans l'appli :** (a) DAC7 s'applique-t-elle à un échange contre des jetons non convertibles ? (b) un abonnement qui lève le plafond de dépense de jetons peut-il être vu comme une vente déguisée de jetons ? Ceci n'est pas un avis juridique |
| 11 | Premier terrain de test | Test concierge sur WhatsApp dans l'école (`mvp-whatsapp.md`), sans mettre l'appli en ligne | Le protocole d'équipe prévoit 30 entretiens, 12 foyers et 4 semaines de test |
| 12 | Grille ERRC mise à jour avec la bourse d'échange | Voir `01-contexte.md` | La grille d'origine éliminait « la communauté » : à présenter au professeur comme un choix argumenté |
| 13 | **1 jeton par habit : risque de déséquilibre** | Plafond de 1 réclamation par mois sans abonnement (26 novembre) ; 1 jeton par pièce | Une doudoune vaut autant qu'un t-shirt. Le barème 1 / 2 / 3 (léger / standard / premium) est **proposé mais non validé** : `tokenCostOf()` est prêt et renvoie 1 |
| 14 | **Quota du mois** | `FREE_CLAIMS_PER_MONTH = 1` | À tester avec 2 ou 3 : trop bas, la bourse paraît fermée ; trop haut, l'abonnement perd son intérêt |
| 15 | **Palier du jeton bonus** | `SCAN_MILESTONE = 35` | À comparer avec 25 et 50 pendant les tests (part des comptes qui l'atteignent, temps nécessaire) |
| 16 | **Gel du jeton bonus** (à confirmer) | Gelé jusqu'à la première pièce valide publiée ; regelé si elle est retirée sous 7 jours (`BONUS_REFREEZE_DAYS`) | Empêche de publier puis retirer aussitôt. Si le bonus a déjà été dépensé, le gel porte sur le prochain jeton : à valider |
| 17 | **Prix de l'abonnement** | Aucun prix affiché ; liste d'attente | Ni prix, ni paiement réel dans la démo |
| 18 | **Barème de la licence partenaire** | Licence annuelle à prix fixe selon la taille (décidé) ; montants inconnus, rien d'affiché | À construire avant les premiers rendez-vous avec des établissements |
| 19 | **Coefficients d'impact** (kg, CO₂) pour le tableau de bord RSE | Aucun équivalent affiché | Attendre des coefficients sourcés (ADEME, Base Empreinte) |
| 20 | **La Carte réservée à l'abonnement** | Sans abonnement : vue Liste (avec distances) ; Carte avec l'abonnement ou la licence partenaire | Le prompt du 26 novembre range la Carte parmi les avantages de l'abonnement ; à confirmer, car la proximité est au cœur de la promesse |
| 21 | **Version anglaise de l'appli** | Les écrans du 26 novembre (Accueil, Scanner, Cercle, Abonnement, Partenaire, tableau de bord) sont traduits ; les écrans plus anciens restent en français | Traduire tout le reste est un chantier à part |
| 22 | **Bonus regelé alors qu'il est déjà dépensé** (relevé par l'agent testeur, 26 novembre) | Le gel porte sur le prochain jeton gagné | Vu par le membre comme « 1 pièce donnée, 0 jeton utilisable ». Alternative : ne plus regeler après une dépense. À trancher avec le point 16 |
| 23 | **Accès au cercle d'établissement** (agent « référente RSE ») | Démo : un code fixe, sans e-mail vérifié, adhésion sans fin | En production : code + e-mail vérifié du domaine de l'école (ou SSO/ENT), code régénérable, essais limités, adhésion valable une année universitaire, départ des diplômés |
| 24 | **Tableau de bord RSE** (agent « référente RSE ») | Démo : 6 derniers mois, définitions affichées, accès libre | À prévoir : compte référent authentifié, choix de période (année universitaire, depuis le lancement), export avec note de méthode, seuil de petits effectifs (RGPD), fiche pour le DPO de l'établissement, taux d'adhésion sur l'effectif déclaré |
| 25 | **Contenu de la licence** (agent « référente RSE ») | Rien d'affiché | Questions attendues en rendez-vous : personnel compris, fin de licence, reconduction, nombre de référents, modération au point d'échange, étudiants de 17 ans (voir point 3) |
| 26 | **Premier lancement et code d'école** (agents « clientes ») | **Fait le 26 novembre** : accueil guidé au premier lancement (règle des jetons, jauge et jeton bonus, code d'école), passé à 4 écrans le 27 novembre avec Looks, « Passer » possible ; lien « Ton école t'a donné un code ? » sur l'Accueil | À tester : part des nouveaux membres qui vont au bout (événement `onboarding_done`) |
| 27 | **Taille et marque au scan** (agents « clientes ») | Non demandées au Scanner | Sans la taille, le filtre « à ma taille » et les alertes perdent leur intérêt |
| 28 | **Absence et refus à la remise** (`no_show`, `refused`) | Aucun parcours dans la démo ; `refused` rend le quota, `no_show` non | Fixer qui récupère jeton et quota selon qui est absent ou refuse |
| 29 | **Mois du quota et fuseau horaire** | Démo : mois lu en UTC | Côté serveur : compter le mois à l'heure de Paris |
| 30 | **Nom réel d'école dans la démo** (« Clermont School of Business, accueil », « Promo CSB ») | Conservé (données d'avant le 26 novembre) | Laisse croire à un partenariat : remplacer par des noms neutres sauf accord de l'école |
