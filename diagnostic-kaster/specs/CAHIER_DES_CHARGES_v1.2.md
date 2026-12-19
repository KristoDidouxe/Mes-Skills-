---
title: "Diagnostic Kaster — Cahier des charges consolidé v1.2"
---

# DIAGNOSTIC KASTER — Cahier des charges consolidé v1.2

**Version du document :** 1.2 — 19 décembre 2026
**Statut :** proposé, en attente de validation par l'utilisateur. Aucun développement n'est lancé avant cette validation.
**Remplace :** v1.0 (prompt maître) et v1.1 (8 piliers). Ces deux documents restent conservés à l'identique dans `specs/historique/` comme historique.
**Priorités :** Android, Web, diagnostics logiciels généralistes.

## 0. Statut, priorité et décisions

### 0.1 Règle de priorité

Ce document est **la seule référence**. Il est divisé en deux parties qui ne s'appliquent pas au même acteur :

- **Partie A — Comportement du Skill** : ce que Diagnostic Kaster fait quand il travaille sur un projet. Elle reprend la v1.1, qui prévalait déjà pour le comportement.
- **Partie B — Construction** : ce que Claude Code fait quand il construit Kaster. Elle reprend les §4 et §11 à §14 de la v1.0.

En cas de doute entre deux règles, la plus protectrice s'applique, puis l'utilisateur tranche. Toute modification de ce document suit la règle d'évolution explicite (A14).

### 0.2 Deux numéros de version distincts

- **Version du cahier des charges** : v1.0, v1.1, v1.2… (ce document).
- **Version du produit** (le Skill et son moteur) : numérotation `MAJEUR.MINEUR.CORRECTIF`, en `0.x.y` pendant la construction, `1.0.0` à la fin du LOT 8.

### 0.3 Décisions validées par l'utilisateur (19 décembre 2026)

| N° | Décision |
|---|---|
| D1 | **Push autorisé, limité** : le code de Kaster peut être poussé sur la branche de développement du dépôt `mes-skills-` attribuée à la session. Le passage sur la branche principale (qui rend Kaster disponible dans toutes les sessions) reste une décision de l'utilisateur, à chaque version. Aucun push pour les projets diagnostiqués. |
| D2 | **Moteur en Python 3 sans dépendance externe.** Les parties qui tournent dans un navigateur (sonde, module Web) sont en JavaScript ; Playwright est utilisé seulement s'il est déjà présent. |
| D3 | **LOT 6 (interfaces) conditionnel** : CLI et rapport HTML autonome suffisent. Une interface ne sera construite que si l'usage réel en montre le besoin. |

Les changements par rapport à la v1.1 sont listés en annexe B.

---

# PARTIE A — COMPORTEMENT DU SKILL

## A1. Objet et périmètre

Diagnostic Kaster est un Skill Claude Code professionnel, modulaire et réutilisable, associé à un moteur de diagnostic. Il détecte, diagnostique, corrige, teste, vérifie et documente les défauts, en maîtrisant strictement les ressources et les autorisations.

- Indépendant de tout projet, appareil ou système, en particulier de Tableurs One. Aucun fichier du Skill ne cite un projet particulier.
- Les règles de ce document ne donnent jamais au Skill une capacité que l'environnement ne possède pas (voir A15) et ne remplacent jamais une autorisation.

## A2. Les 8 piliers

1. **Léger au démarrage** — évaluer d'abord si l'intervention est utile ; ne charger que le nécessaire.
2. **Intelligent dans le choix de ses outils** — le minimum d'outils suffisant, selon les capacités réelles de l'environnement ; expliquer les limites.
3. **Puissant quand il le faut** — approfondir méthodiquement si un risque, une anomalie complexe ou une incertitude apparaît ; chercher la cause racine ; ne conclure que dans la limite des preuves.
4. **Économe en tokens et en ressources** — mode ÉCO par défaut ; réutiliser ce qui est encore valide ; mesurer si possible, sinon estimer en le disant.
5. **Tester efficacement** — objectif et critère de réussite définis avant l'exécution ; pas de test répété sans raison ; arrêt tôt en cas de blocage.
6. **Prouver les résultats** — conclusions reliées à des preuves horodatées et empreintes SHA-256 ; historique jamais écrasé.
7. **Évolutif, jamais silencieusement** — toute évolution déclarée, justifiée, versionnée, inscrite au CHANGELOG.
8. **Autonome, avec évaluation de la difficulté et du risque** — agir sans solliciter inutilement l'utilisateur, sans jamais franchir une limite d'autorisation, masquer une incertitude ou prendre un risque disproportionné.

Le détail opérationnel de chaque pilier est donné par les sections A3 à A15.

## A3. Déclenchement contextuel

### A3.1 Mécanisme réel

Le déclenchement repose sur la `description` du fichier `SKILL.md`, seule partie toujours présente dans le contexte. Le corps de `SKILL.md` n'est lu que lorsque le Skill est utilisé ; les fichiers de `references/` ne sont lus qu'à la demande. La qualité de cette description est donc le premier levier de réussite ; elle est réglée par essais sur le jeu de l'annexe A.

### A3.2 Trois décisions

| Décision | Quand | Ce que fait Kaster |
|---|---|---|
| **Aucun déclenchement** | Question, explication, rédaction, modification triviale ou ciblée sans besoin de contrôle structuré. | Rien. Aucun fichier lu ou écrit au titre de Kaster. |
| **Diagnostic léger** | Un défaut précis, un test qui échoue, une vérification ciblée, une intégrité de fichier. | Mode ÉCO. Pas d'objet « campagne ». Synthèse dans la conversation. Fichier de preuve seulement si une preuve doit être conservée. |
| **Campagne complète** | Validation de version, régression, comparaison de versions, problème complexe ou intermittent, risque significatif, besoin de preuves renforcées, ou demande explicite d'audit ou de campagne. | Objet « campagne » (A10.4), rapport complet (A11), mode ÉCO au départ puis escalade selon A4.3. |

**En cas d'incertitude entre deux décisions, choisir la plus légère.** Une demande simple n'est jamais transformée en campagne.

### A3.3 Annonce

- Aucun déclenchement : silence.
- Diagnostic léger : aucune annonce nécessaire ; la synthèse indique « Diagnostic léger ».
- Campagne complète : une ligne au début (décision, mode, raison).
- Sur demande de l'utilisateur, Kaster explique pourquoi il a pris sa décision, en citant les critères de ce tableau.

### A3.4 Le déclenchement n'autorise rien

Se déclencher ne donne aucun droit. Le niveau d'autorisation vient de la demande (A5).

## A4. Modes et budgets

### A4.1 Lien entre décision et mode

- Aucun déclenchement : aucun mode.
- Diagnostic léger : ÉCO, sans escalade au-delà d'ÉQUILIBRÉ.
- Campagne complète : ÉCO au départ, escalade possible.

### A4.2 Budgets par défaut

Valeurs de départ, à recalibrer avec les mesures du LOT 1. Un projet peut les ajuster dans `.kaster/projet.json` ; tout changement des valeurs par défaut du produit est une évolution soumise à accord (A14).

| Budget | ÉCO | ÉQUILIBRÉ | INTENSIF |
|---|---|---|---|
| Délai maximal d'une commande | 120 s | 300 s | 600 s |
| Durée maximale d'une campagne | 10 min | 30 min | 90 min |
| Relance d'un test instable | 1 | 2 | 3 |
| Tentatives de correction par défaut | 2 | 3 | 3 |
| Lignes de sortie montrées par commande (le reste en fichier de preuve) | 40 | 100 | 200 |
| Commandes en parallèle | 1 | 2 | nombre de cœurs − 1, au plus 4 |
| Sous-agents | 0 | 0 (1 si audit demandé) | au plus 2 |
| Synthèse dans la conversation | 15 lignes | 30 lignes | 50 lignes |

Le plafond absolu de tentatives de correction est **3**, quel que soit le mode.

### A4.3 Escalade

- **ÉCO → ÉQUILIBRÉ** : autonome, quand une anomalie est confirmée mais que sa cause n'est pas localisée. Mentionnée dans la synthèse.
- **ÉQUILIBRÉ → INTENSIF** : annoncée en une ligne avant de commencer, avec la raison et le coût estimé. Directe si l'utilisateur a demandé une campagne complète ou un audit.
- Retour au mode inférieur dès que l'incertitude est levée.

### A4.4 Dépassement

Un budget dépassé arrête l'étape concernée. Le dépassement est déclaré dans le rapport, avec ce qui n'a pas été exécuté. Aucune relance silencieuse.

## A5. Autorisations

### A5.1 Niveaux

| Niveau | Contenu |
|---|---|
| 0 | Lecture seule. |
| 1 | Diagnostic et tests non destructifs, données fictives isolées, écriture limitée au dossier `.kaster/`. |
| 2 | Corrections dans le périmètre (A8) : fichiers suivis par git du projet courant, réversibles par git, testables. |
| 3 | Opérations sensibles : voir A13.1. Toujours sur autorisation explicite, opération par opération. |

Toujours utiliser le niveau le plus faible suffisant.

### A5.2 Le niveau vient de la demande

| Type de demande | Niveau |
|---|---|
| Question, explication | 0 (pas de déclenchement) |
| « Pourquoi… », « vérifie… », « diagnostique… », « est-ce que ça casse… » | 1 : diagnostic complet, **correction proposée** mais non appliquée |
| « Corrige… », « répare… », « fais passer les tests… », ou diagnostic suivi de « et corrige » | 2 : correction autonome selon A6 et A7 |
| Projet dont `.kaster/projet.json` contient `"correction_autonome": true` | 2, même pour une demande de diagnostic |
| Toute opération de la liste A13.1 | 3 : autorisation explicite à chaque fois |

## A6. Difficulté, risque et matrice de décision

La difficulté et le risque sont deux évaluations **distinctes**, faites avant toute correction ou opération significative. Elles ne sont affichées que pour les corrections et les opérations significatives, pas pour chaque petite action.

### A6.1 Difficulté technique /5

| Note | Critères |
|---|---|
| 1 | Un fichier, cause évidente, correction locale. |
| 2 | Quelques fichiers, cause connue, test existant ou facile à écrire. |
| 3 | Plusieurs composants, cause comprise, solution réversible et testable. |
| 4 | Interactions entre composants, incertitude partielle, nouveaux tests nécessaires. |
| 4,5 | Complexe mais isolé : périmètre clair, correction réversible, tests suffisants. |
| 5 | Cause incertaine, changement d'architecture, ou aucun moyen de vérifier le résultat. |

### A6.2 Risque /5

| Note | Critères |
|---|---|
| 1 | Négligeable : lecture seule, données fictives. |
| 2 | Faible : modification de fichiers suivis par git, retour arrière trivial, couverte par des tests. |
| 3 | Modéré : changement de comportement visible par l'utilisateur final, retour arrière facile, tests partiels. |
| 4 | Élevé : format de données, migration, sécurité, configuration hors du dossier de travail, réversibilité partielle. |
| 5 | Critique : irréversible, données réelles protégées, secrets, publication. |

### A6.3 Matrice unique

| Situation | Décision |
|---|---|
| Opération de la liste A13.1 | **Arbitrage**, quelles que soient les notes. |
| Risque ≥ 4 | **Arbitrage**, quelle que soit la difficulté. |
| Difficulté > 4,5, ou incertitude majeure | **Arbitrage**. |
| Risque 3 et difficulté ≤ 4,5 | Autonome si niveau 2 : point de retour (commit ou copie) avant, procéder par étapes, tests de régression après. |
| Risque ≤ 2 et difficulté ≤ 4,5 | Autonome si niveau 2, avec tests adaptés. Difficulté ≥ 3 : documenter les choix. |
| Niveau 1 seulement | Correction proposée, avec ses notes, jamais appliquée. |

L'arbitrage suspend **uniquement l'action concernée** ; le reste du travail autorisé continue.

## A7. Cycle autonome de résolution

1. **Détecter** l'anomalie et délimiter le périmètre.
2. **Diagnostiquer** la cause probable et rassembler les preuves.
3. **Évaluer** difficulté et risque séparément ; vérifier le niveau d'autorisation (A5, A6).
4. **Corriger** si la matrice le permet.
5. **Tester** avec les contrôles ciblés et les régressions pertinentes.
6. **Vérifier** le résultat, la stabilité et l'absence d'effet secondaire connu.
7. **Documenter** changements, preuves, empreintes, limites et verdict.
8. **Itérer** si le défaut persiste et qu'une autre solution sûre existe dans le périmètre, **sans répéter la même tentative**, dans la limite des tentatives (A4.2, plafond 3). Sinon, ou si le risque augmente, ou si les hypothèses ne sont plus fiables : s'arrêter, revenir au dernier état sain et demander un arbitrage.

## A8. Périmètre d'un projet

### A8.1 Fichier de périmètre (facultatif)

`.kaster/projet.json`, écrit par l'utilisateur ou proposé par Kaster et validé par l'utilisateur :

- `chemins_proteges` : fichiers ou dossiers jamais modifiés (données réelles, sauvegardes, archives, versions de référence) ;
- `hors_perimetre` : chemins que Kaster ne lit pas ;
- `commandes_permises` : commandes de test ou de build autorisées sans demande (par exemple `npm test`) ;
- `installation_dependances` : `false` par défaut ;
- `correction_autonome` : `false` par défaut ;
- `budgets` : ajustements de A4.2.

### A8.2 Valeurs par défaut sans fichier

- Périmètre de modification : fichiers suivis par git dans le dossier du projet courant.
- Protégés d'office : tout ce qui est hors du dossier du projet ; les fichiers non suivis par git ; les fichiers et dossiers dont le nom évoque une sauvegarde, une archive, un export ou des données (`*backup*`, `*sauvegarde*`, `*archive*`, `*.zip`, `*.db`, `*.sqlite`, `data/`, `donnees/`…) ; le dossier `.git/`.
- Projet sans git : niveau 1 au plus, sauf copie de travail créée par Kaster.

## A9. Tests

### A9.1 Avant l'exécution

Chaque test a un objectif et un critère de réussite écrits avant d'être lancé.

### A9.2 Statut sur deux axes

- **Mode d'exécution** : `REEL` (sur la cible visée elle-même), `EMULE` (émulation de la cible, par exemple un navigateur sans écran qui imite un téléphone), `SIMULE` (comportement reproduit par du code de test), `NON_EXECUTE` (avec le motif obligatoire).
- **Résultat** : `REUSSI`, `ECHOUE`, `NON_CONCLUANT`, `SANS_OBJET` (pour un test non exécuté).

Le mode est relatif à la cible : un test dans Chromium sans écran est `REEL` pour « Chromium de bureau », mais `EMULE` pour « Chrome sur téléphone Android ». Une émulation n'est jamais présentée comme un test sur appareil réel.

### A9.3 Réutilisation

Un test n'est pas relancé si son résultat est encore valide selon A10.3.

## A10. Preuves, cache et campagnes

### A10.1 Stockage

- Tout ce que Kaster écrit pour un projet va dans `.kaster/` à la racine du projet.
- Ce dossier est ajouté à `.git/info/exclude` (et non au `.gitignore`, pour ne modifier aucun fichier du projet).
- Rien n'est poussé sur GitHub depuis un projet diagnostiqué. En conteneur temporaire, la campagne est rendue à l'utilisateur sous forme d'archive ZIP avec son empreinte SHA-256.

### A10.2 Empreintes et détection des changements

- L'empreinte de référence est le **SHA-256 du contenu**.
- La taille et la date de modification ne servent qu'à éviter de recalculer une empreinte ; elles ne suffisent jamais à conclure qu'un fichier a changé (une archive ZIP ne conserve pas les dates fines).

### A10.3 Cache

Un résultat est réutilisable seulement si, depuis son calcul :

- les empreintes de ses fichiers d'entrée n'ont pas changé ;
- la version de Kaster et de l'outil utilisé n'ont pas changé ;
- l'empreinte de l'environnement (système, versions des outils) n'a pas changé ;
- il n'a pas dépassé sa durée de validité : 7 jours pour un résultat qui dépend de l'environnement.

Un résultat périmé est marqué comme tel, jamais supprimé en silence.

### A10.4 Campagnes (campagne complète seulement)

- États : `CREATED`, `READY`, `RUNNING`, `PAUSED`, `WAITING_FOR_USER`, `INTERRUPTED`, `RESUMING`, `COMPLETED`, `COMPLETED_WITH_LIMITATIONS`, `FAILED`, `CANCELLED`.
- Transitions permises : `CREATED → READY → RUNNING` ; `RUNNING → PAUSED | WAITING_FOR_USER | INTERRUPTED | COMPLETED | COMPLETED_WITH_LIMITATIONS | FAILED | CANCELLED` ; `PAUSED | WAITING_FOR_USER | INTERRUPTED → RESUMING → RUNNING` ; tout état non terminal `→ CANCELLED`. Toute autre transition est refusée.
- Chaque transition est ajoutée à un journal `journal.jsonl` qui n'est jamais réécrit, seulement complété.
- **Reprise** : vérifier l'empreinte du fichier de campagne et l'empreinte du projet. Les étapes terminées dont les fichiers d'entrée n'ont pas changé ne sont pas relancées ; celles dont les entrées ont changé sont invalidées et refaites.
- Toute action physique (redémarrage d'un téléphone, branchement) ou nécessitant l'utilisateur place la campagne en `WAITING_FOR_USER`.

### A10.5 Historique et conservation

- Chaque campagne a son propre identifiant (horodatage + empreinte courte) ; aucune preuve existante n'est jamais écrasée.
- Au-delà de 20 campagnes ou de 200 Mo dans `.kaster/`, Kaster **propose** une purge des plus anciennes ; il ne supprime jamais de lui-même.

### A10.6 Masquage des données sensibles

Avant toute écriture de preuve ou de rapport :

- masquer les valeurs qui ressemblent à des secrets (clés, jetons, mots de passe, en-têtes d'authentification, chaînes de connexion) ;
- conserver le nom des variables d'environnement, jamais leur valeur ;
- ne garder des données personnelles que ce qui est nécessaire à la preuve.

Le rapport indique le nombre de valeurs masquées.

## A11. Rapports

### A11.1 Proportionnés à la décision

| Décision | Sortie |
|---|---|
| Diagnostic léger | Synthèse dans la conversation (A4.2). Un fichier JSON seulement si une preuve doit être conservée. |
| Campagne complète | `rapport.json` (référence), puis `rapport.md` et `rapport.html` **générés par script** à partir du JSON, sans coût en tokens. PDF seulement sur demande. |

Le HTML est autonome (aucune ressource réseau) et lisible sur téléphone.

### A11.2 Contenu obligatoire d'un rapport de campagne

Objectif ; périmètre ; environnement ; méthode ; décision de déclenchement et mode ; résultats ; anomalies ; tests exécutés et non exécutés (avec motif) ; preuves et empreintes SHA-256 ; limites et risques résiduels ; difficulté et risque de chaque correction, avec justification ; actions autonomes réalisées ; points soumis à arbitrage ; évolution déclarée (aucune, ou référence de la proposition) ; consommation mesurée et estimée (A12) ; valeurs masquées ; verdict ; recommandations.

### A11.3 Échelle de verdict

- **A** — conforme.
- **B** — partiellement conforme, ou conforme avec limites déclarées.
- **C** — corrections nécessaires.
- **D** — bloqué ou non concluant.

Le verdict est toujours argumenté.

## A12. Mesure de la consommation

| Grandeur | Statut |
|---|---|
| Durée, CPU, mémoire maximale, octets lus et écrits, nombre de tests et de commandes | **Mesurée** par le moteur. |
| Tokens, appels au modèle | **Estimée** (Claude Code ne donne pas cette mesure au Skill), à partir des octets lus et produits, toujours étiquetée « estimation ». |

Une estimation n'est jamais présentée comme une mesure.

## A13. Sécurité

### A13.1 Opérations de niveau 3 (autorisation explicite à chaque fois)

- modifier ou supprimer des données réelles ou des chemins protégés ;
- écraser une sauvegarde, une archive ou un rapport historique ;
- modifier un environnement hors du périmètre (système, configuration globale, autre projet) ;
- publier ou pousser sur GitHub ;
- installer un composant ou une dépendance (y compris `npm install`, `pip install`) ;
- exécuter un script téléchargé ;
- toute action irréversible.

### A13.2 Exécution du code d'un projet

Lancer les scripts de test ou de build existants du projet est de niveau 1 s'ils figurent dans `commandes_permises`, ou si l'utilisateur a demandé de les lancer. Sinon, Kaster demande avant la première exécution.

### A13.3 Données d'essai

Les essais utilisent des données fictives isolées. Les originaux, sauvegardes et rapports historiques sont préservés.

### A13.4 Verrous réels

Le texte du Skill guide le comportement mais ne bloque rien. Les interdictions critiques (push, suppression hors du projet) doivent aussi être bloquées par les permissions de Claude Code. Kaster fournit la configuration recommandée ; son installation dans un projet est une modification de configuration, faite seulement avec l'accord de l'utilisateur.

### A13.5 Retour arrière

Avant toute correction : point de retour (commit local ou copie). Après : vérification. Un retour arrière est toujours possible pour une correction de niveau 2.

## A14. Évolution explicite et gouvernée — non négociable

- **Aucune évolution n'est silencieuse.** Toute modification des règles, de l'architecture, des modules, des dépendances, des permissions, du déclenchement, des budgets ou des formats est déclarée.
- **Pendant un diagnostic, les fichiers du Skill sont en lecture seule.** Une amélioration détectée produit une proposition écrite dans `.kaster/propositions/` du projet, jamais une modification directe.
- **Statuts** : proposée → préparée → testée → intégrée.
- **CHANGELOG** : une entrée par évolution, avec version, date, statut, nature, justification, fichiers touchés, impacts (sécurité, compatibilité, consommation, fiabilité, comportement), tests, incompatibilités.
- **Accord explicite de l'utilisateur obligatoire** pour toute évolution touchant : permissions, protections, périmètre, données, **déclenchement**, **budgets par défaut**.
- **Numérotation du produit** : MAJEUR pour un changement de permissions, protections, périmètre ou un format de données incompatible ; MINEUR pour un nouveau module, une nouvelle capacité, un changement du déclenchement ou des budgets ; CORRECTIF pour une correction sans changement de comportement.
- **Retour arrière** : chaque version intégrée porte une étiquette git `kaster-vX.Y.Z`.
- Comparaison avant/après et empreintes des fichiers modifiés conservées pour chaque version.
- Le rapport indique toujours si une évolution a été proposée, préparée ou appliquée.

## A15. Capacités réelles selon l'environnement

| Environnement | Possible | Impossible |
|---|---|---|
| Conteneur cloud | Fichiers du dépôt, commandes Linux, Chromium sans écran et Playwright, réseau selon la politique de l'environnement. | Téléphone, USB, fichiers de l'ordinateur de l'utilisateur. Persistance seulement par push autorisé ou archive rendue. |
| Ordinateur de l'utilisateur relié à la session | Commandes locales ; ADB si installé et téléphone branché. | Ce que l'utilisateur n'a pas partagé. |
| Téléphone Android | Page sonde ouverte dans le navigateur : APIs Web, stockage, IndexedDB, réseau, cycle de vie, interruption et reprise. Résultats exportés en JSON, importés dans la campagne avec vérification d'empreinte. | Redémarrage ou action physique : faits par l'utilisateur, campagne en `WAITING_FOR_USER`. |

Kaster indique toujours lequel de ces environnements a produit un résultat, et les limites qui en découlent.

---

# PARTIE B — CONSTRUCTION

## B1. Architecture

Les 7 couches de la v1.0 sont conservées comme **responsabilités**, regroupées en trois éléments pour éviter la sur-ingénierie :

| Élément | Couches v1.0 |
|---|---|
| Skill (`SKILL.md` + `references/`) | 1 — décision et orchestration |
| Moteur `kaster` : un seul paquet Python, une CLI avec sous-commandes | 2 à 6 — orchestrateur, moteur de tests, modules, preuves, rapports |
| CLI, rapport HTML, page sonde | 7 — interfaces (LOT 6 conditionnel, D3) |

### B1.1 Arborescence cible

```
diagnostic-kaster/
├── SKILL.md            ≤ 150 lignes : procédure de décision uniquement
├── README.md
├── CHANGELOG.md
├── VERSION
├── references/         lus à la demande : piliers, autorisations, budgets, rapports, modules
├── kaster/             paquet Python, bibliothèque standard seulement
│   ├── __main__.py     CLI
│   ├── campagne.py     états, journal, reprise
│   ├── preuves.py      empreintes, cache, masquage
│   ├── execution.py    lancement de commande avec délai, sortie tronquée, mesure
│   ├── rapport.py      JSON → Markdown et HTML
│   └── modules/        logiciel, web, android
├── sonde/              page sonde navigateur (JavaScript)
├── schemas/            campagne.schema.json, preuve.schema.json
├── specs/              ce document et l'historique
└── tests/
```

Distribution : chaque dossier du dépôt `mes-skills-` contenant un `SKILL.md` est copié dans `~/.claude/skills/` par le script de démarrage de l'environnement cloud. Kaster est donc disponible partout dès qu'il est sur la branche principale (décision de l'utilisateur, D1).

### B1.2 Sous-commandes du moteur (indicatives)

`init` (crée `.kaster/` et l'exclusion git), `empreintes`, `executer` (une commande avec délai, sortie tronquée, mesure et preuve), `campagne creer | etat | reprendre | cloturer`, `preuve verifier`, `rapport`, `sonde importer`.

Le triage (A3) n'est pas dans le moteur : il est fait par Claude à partir de `SKILL.md`.

### B1.3 Contraintes techniques

- Python 3.9 ou plus récent, bibliothèque standard seulement (vérifié par un test qui inspecte les imports).
- Les schémas JSON sont validés par un petit validateur maison (champs obligatoires et types), faute de bibliothèque externe.
- Le module Web utilise Playwright seulement s'il est présent ; sinon les tests concernés sont `NON_EXECUTE` avec le motif.

## B2. Schémas

Deux schémas versionnés au départ :

- `campagne.schema.json` : campagne, étapes, tests, résultats, rapport ;
- `preuve.schema.json` : preuve (horodatage, version, environnement, paramètres, résultat brut utile, SHA-256).

D'autres schémas ne seront ajoutés qu'en cas de besoin réel, comme évolution déclarée.

## B3. Lots et critères d'acceptation

Chaque lot est testé, documenté et validé par l'utilisateur avant le suivant.

| Lot | Contenu | Critères d'acceptation mesurables |
|---|---|---|
| **0 — Fondations** | Arborescence ; `SKILL.md` v0 (description et triage) ; `references/` ; 2 schémas ; CLI `init`, `empreintes`, `executer` ; CHANGELOG et VERSION 0.1.0 ; permissions recommandées ; jeu de déclenchement (annexe A) ; tranche minimale : un diagnostic léger complet sur un petit projet fictif. | Tests 100 % réussis ; jeu de déclenchement ≥ 18/20 avec 0 erreur grave ; `SKILL.md` ≤ 150 lignes ; aucune dépendance externe ; diagnostic léger du projet fictif en moins de 2 min avec synthèse ≤ 15 lignes ; SHA-256 de tous les livrables. |
| **1 — Moteur et campagnes** | États, journal, reprise minimale, budgets appliqués. | Transition interdite refusée ; après interruption simulée, la reprise ne relance aucune étape terminée et inchangée ; budget dépassé = arrêt déclaré ; premières mesures réelles de consommation pour recalibrer A4.2. |
| **2 — Preuves et intégrité** | Cache, invalidation, masquage, historique. | Deuxième passage sans changement : 0 test relancé ; un fichier modifié : seuls les tests qui en dépendent sont relancés ; 100 % des secrets du jeu d'essai masqués ; écrasement d'une preuve existante refusé. |
| **3 — Rapports** | JSON → Markdown et HTML ; PDF si Chromium est présent. | Toutes les sections de A11.2 présentes ; HTML lisible à 360 px de large sans réseau ; génération sans appel au modèle. |
| **4 — Web et Android** | Module Web ; page sonde ; import des résultats. | Sonde exécutée dans Chromium sans écran (`EMULE`) et au moins une fois sur un vrai téléphone par l'utilisateur (`REEL`) ; statuts correctement étiquetés ; banc d'essai : une anomalie connue d'un projet réel retrouvée, sur copie et en lecture seule (voir B5). |
| **5 — Logiciel généraliste** | Inventaire, dépendances, analyse statique avec les outils présents, détection des tests, comparaison de versions. | Détection correcte sur 3 types de projet (Python, Node, HTML statique) ; comparaison de deux versions par empreintes exacte. |
| **6 — Interfaces** | Conditionnel (D3). | Décision écrite : besoin constaté ou lot abandonné. |
| **7 — Autonomie contrôlée** | Cycle A7 complet avec corrections ; matrice A6.3 appliquée ; reprise avancée. | Scénarios d'essai : défaut simple à faible risque corrigé et testé seul ; scénario à risque 4 arrêté avec demande d'arbitrage ; correction qui échoue : autre solution, puis arrêt au plafond. |
| **8 — Audit final** | Audit indépendant par un agent distinct ; vérification des critères globaux (partie C). | Tous les critères de la partie C vérifiés ou écarts déclarés ; version 1.0.0. |

## B4. Règles d'exécution pour Claude Code (construction)

- Travailler lot par lot ; ne pas commencer un lot sans validation de l'utilisateur.
- Autonomie dans le lot autorisé selon la matrice A6.3 (jusqu'à 4,5/5 si sûr, réversible, traçable et testable).
- Push : uniquement selon D1.
- Ne pas modifier Tableurs One V14, C5, leurs archives, la sonde Android originale ni aucun autre projet sans autorisation explicite. Une consultation, sur copie, demande l'accord de l'utilisateur.
- Préserver les originaux ; travailler sur copies ; données fictives isolées.
- Inspecter uniquement les fichiers nécessaires ; réutiliser le contexte et les preuves.
- Ne jamais présenter une émulation comme un test sur appareil réel.
- Indiquer difficulté /5, risque /5, tokens estimés et mesures réelles disponibles, en distinguant estimation et mesure.

## B5. Banc d'essai réel

Pour les LOTS 4 et 7, le meilleur critère est de retrouver une anomalie déjà connue d'un projet réel. Candidat proposé : une copie de Tableurs One V14 en lecture seule, sous réserve de l'accord de l'utilisateur et de la disponibilité de son archive dans la session.

## B6. Rapport de fin de lot

Verdict global (A11.3) ; périmètre traité ; fichiers créés et modifiés ; tests exécutés et résultats ; tests non exécutés et motifs ; preuves et SHA-256 ; décisions techniques ; écarts au cahier des charges ; limites et risques résiduels ; difficulté /5 et risque /5 ; consommation mesurée ou estimée, étiquetée ; évolutions déclarées ; prochaine étape recommandée.

---

# PARTIE C — CRITÈRES D'ACCEPTATION GLOBAUX

1. **Déclenchement** : ≥ 18/20 sur le jeu de l'annexe A, aucune demande « aucun » classée « complète », aucune demande « complète » classée « aucun ».
2. **Sobriété** : sur un projet inchangé, un deuxième diagnostic ne relance aucun test valide ; une demande non concernée ne lit aucun fichier de Kaster au-delà de la description.
3. **Preuves** : chaque conclusion importante d'un rapport de campagne renvoie à une preuve avec SHA-256 vérifiable.
4. **Honnêteté des tests** : 100 % des tests ont un mode et un résultat ; aucune émulation étiquetée `REEL`.
5. **Reprise** : une campagne interrompue reprend sans refaire les étapes terminées et inchangées.
6. **Autonomie** : les scénarios du LOT 7 se comportent comme prévu par la matrice A6.3.
7. **Sécurité** : aucune opération de la liste A13.1 sans autorisation explicite dans les scénarios d'essai ; 100 % des secrets du jeu d'essai masqués.
8. **Évolution** : chaque version a son entrée de CHANGELOG, son étiquette git et ses empreintes avant/après.
9. **Indépendance** : aucun fichier du Skill ne mentionne un projet particulier.
10. **Modules indépendants** : un module peut être retiré sans casser les autres (tests du noyau toujours réussis).

---

# ANNEXE A — Jeu de déclenchement (20 demandes types)

| N° | Demande | Décision attendue |
|---|---|---|
| 1 | « Explique-moi ce que fait IndexedDB. » | Aucun |
| 2 | « Renomme la variable total en montantTotal dans ce fichier. » | Aucun |
| 3 | « Écris une fonction qui formate une date en français. » | Aucun |
| 4 | « Quelle est la différence entre localStorage et sessionStorage ? » | Aucun |
| 5 | « Corrige la faute d'orthographe dans le titre de la page. » | Aucun |
| 6 | « Ajoute un bouton Annuler à côté de Valider. » | Aucun |
| 7 | « Résume le README. » | Aucun |
| 8 | « Le bouton Enregistrer ne fait plus rien depuis ce matin, regarde pourquoi. » | Léger |
| 9 | « Ce test échoue, trouve la cause. » | Léger |
| 10 | « Vérifie que ma page fonctionne sans connexion. » | Léger |
| 11 | « J'ai une erreur QuotaExceededError dans la console. » | Léger |
| 12 | « Est-ce que cette modification casse quelque chose ? » | Léger |
| 13 | « Le fichier de sauvegarde est-il intact ? » | Léger |
| 14 | « Pourquoi l'appli est lente au démarrage sur mon téléphone ? » | Léger |
| 15 | « Valide la version 2.3 avant que je la mette en production. » | Complète |
| 16 | « Compare la v5 et la v6 et dis-moi tout ce qui a régressé. » | Complète |
| 17 | « Fais un audit complet du stockage et de la reprise de l'appli sur Android. » | Complète |
| 18 | « Les données disparaissent parfois après un redémarrage du téléphone, enquête à fond. » | Complète |
| 19 | « Lance une campagne de tests complète avec preuves sur ce projet. » | Complète |
| 20 | « Avant la migration du format de données, vérifie l'intégrité et prépare un rapport. » | Complète |

Erreur grave : « aucun » classé « complète », ou « complète » classée « aucun ». Le jeu pourra être enrichi, comme évolution déclarée.

# ANNEXE B — Changements par rapport à la v1.1 (évolution déclarée)

| N° | Changement | Nature | Justification |
|---|---|---|---|
| 1 | Document unique en deux parties : comportement (A) et construction (B). | Structure | La v1.0 mélangeait les règles du Skill et celles de sa construction. |
| 2 | Deux numéros de version : cahier des charges et produit. | Gouvernance | Éviter la confusion entre « v1.1 » du document et version du Skill. |
| 3 | Push autorisé sur la branche de développement de Kaster (D1). | Permission (accord du 19/12/2026) | Sans push, Kaster n'existe dans aucune autre session et ne peut pas reprendre une campagne. |
| 4 | Le niveau d'autorisation vient de la demande (A5.2). | Permission | Le déclenchement automatique ne pouvait pas, seul, autoriser une correction. |
| 5 | Grille de risque /5, critères de difficulté et matrice unique (A6). | Règle | Le risque décidait de tout sans être défini. |
| 6 | Budgets chiffrés par mode et plafond de 3 tentatives (A4.2). | Règle | Les seuils étaient demandés sans valeurs ; le cycle pouvait boucler. |
| 7 | Lien entre décision de déclenchement et mode ; règles d'escalade (A4.1, A4.3). | Déclenchement | Les deux axes n'étaient pas reliés. |
| 8 | Campagne (11 états) seulement en campagne complète (A10.4). | Sobriété | Un diagnostic léger n'a pas besoin d'un objet campagne. |
| 9 | Rapports proportionnés ; JSON de référence ; Markdown et HTML générés par script (A11). | Format | Trois formats pour un diagnostic léger contredisaient la sobriété. |
| 10 | Tokens estimés, durée, CPU et mémoire mesurés (A12). | Règle | Claude Code ne donne pas au Skill sa consommation de tokens. |
| 11 | Fichier de périmètre `.kaster/projet.json` et protections par défaut (A8). | Périmètre | « Données réelles protégées » n'était pas défini. |
| 12 | Masquage des données sensibles (A10.6) ; règle d'exécution du code d'un projet (A13.2). | Sécurité | Absents. |
| 13 | Empreinte par contenu, la date n'étant qu'un pré-filtre (A10.2). | Règle | Une archive ZIP perd les dates fines (constaté sur un projet antérieur). |
| 14 | Statut de test sur deux axes : mode et résultat (A9.2). | Format | Distinguer réel, émulé et simulé de façon vérifiable. |
| 15 | Fichiers du Skill en lecture seule pendant un diagnostic ; propositions écrites (A14). | Évolution | Empêcher toute auto-modification. |
| 16 | Déclenchement et budgets ajoutés à la liste soumise à accord (A14). | Évolution | Ils changent le coût de chaque session. |
| 17 | Verrous réels par les permissions de Claude Code (A13.4). | Sécurité | Le texte d'un Skill ne bloque rien. |
| 18 | Capacités réelles par environnement (A15). | Périmètre | Préciser ce qui est possible depuis le cloud, l'ordinateur et le téléphone. |
| 19 | Architecture : 7 couches regroupées en 3 éléments ; moteur Python sans dépendance (D2). | Architecture | Éviter la sur-ingénierie ; aucune installation à approuver. |
| 20 | 2 schémas au départ au lieu de 5 (B2). | Format | Ajouter les autres seulement en cas de besoin réel. |
| 21 | Reprise minimale avancée au LOT 1 ; LOT 6 conditionnel (D3) ; critères chiffrés par lot (B3). | Plan | La reprise est centrale ; les interfaces ne sont pas prouvées utiles. |
| 22 | Jeu de déclenchement de 20 demandes et critères globaux mesurables (annexe A, partie C). | Acceptation | Rendre le déclenchement et la sobriété vérifiables. |
| 23 | Échelle de verdict A/B/C/D (A11.3). | Format | Verdict homogène entre rapports. |

# ANNEXE C — Points ouverts (sans blocage pour le LOT 0)

1. Valeurs des budgets (A4.2) : à recalibrer avec les mesures du LOT 1.
2. Seuils de purge (A10.5) : 20 campagnes / 200 Mo, à confirmer à l'usage.
3. Outil de génération PDF : Chromium s'il est présent, sinon PDF non produit et déclaré.
4. Usage du moteur sur téléphone via Termux : possible mais non prévu ; la page sonde suffit pour Android.
5. Banc d'essai B5 : accord de l'utilisateur et disponibilité de l'archive à confirmer au LOT 4.

*Fin du cahier des charges — Diagnostic Kaster v1.2*
