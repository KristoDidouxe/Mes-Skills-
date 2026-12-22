# Modèles du Chef de chantier

## 1. Fichier de suivi `chantier/chantier.json`

Source de vérité du chantier, tenue à jour par le Chef après chaque contrôle (jamais par un ouvrier). `node avancement.js chantier/chantier.json` en tire le tableau de bord.

```json
{
  "projet": "Nom du projet",
  "version_regles": "1.0",
  "autorisations": ["modifier les fichiers du dossier app/", "lancer les tests"],
  "interdits": ["pousser sur GitHub", "supprimer des données", "modifier les réglages ou permissions"],
  "lots": [
    {
      "id": "L1",
      "titre": "Moteur de calcul",
      "objectif": "Ce que le lot doit produire, en une phrase.",
      "depend_de": [],
      "difficulte": 3,
      "risque": "moyen",
      "budget_tokens": 250000,
      "tokens_reels": null,
      "ouvrier": null,
      "statut": "a_faire",
      "criteres": [
        { "id": "L1.1", "texte": "Les 12 cas de test du cahier passent", "verification": "node test/calc.test.js → code 0", "statut": "non_verifie", "preuve": "" },
        { "id": "L1.2", "texte": "Aucun fichier hors app/calc/ modifié", "verification": "git diff --stat base..lot", "statut": "non_verifie", "preuve": "", "poids": 1 }
      ],
      "anomalies": [],
      "blocages": []
    }
  ]
}
```

- `statut` d'un lot : `a_faire`, `en_cours`, `en_controle`, `termine`, `bloque`, `arbitrage` (attend l'utilisateur).
- `statut` d'un critère : `non_verifie`, `valide`, `echec`. Un critère `valide` sans `preuve` n'est pas compté.
- `poids` (facultatif, 1 par défaut) : pour un critère qui pèse plus que les autres.
- `tokens_reels` : uniquement la valeur `subagent_tokens` rapportée par l'outil, cumulée si l'ouvrier a été relancé. Jamais une estimation.

## 2. Consigne d'un ouvrier (prompt de l'outil Agent)

Un ouvrier part de zéro : il ne connaît ni la conversation, ni l'utilisateur, ni les autres lots. Tout ce dont il a besoin est dans sa consigne.

```
Tu es l'ouvrier du lot <ID> d'un chantier logiciel dirigé par un Chef de chantier.
Tu travailles en autonomie complète jusqu'au terme du lot : analyser, planifier, exécuter,
tester, corriger, documenter. Ne pose pas de question pour ce que tu peux trancher toi-même.

PROJET : <une phrase sur le projet>
DOSSIER : <chemin absolu> (tu ne touches à rien en dehors)
CONTEXTE UTILE : <ce que l'ouvrier doit savoir : fichiers clés, conventions, décisions déjà prises>

OBJECTIF DU LOT : <ce que le lot doit produire>

CRITÈRES D'ACCEPTATION (tous doivent être prouvés) :
- <ID.1> <critère> — vérification : <commande ou méthode>
- <ID.2> ...

AUTORISÉ : <liste>
INTERDIT : modifier les réglages, permissions, hooks, CLAUDE.md ou cette skill ; pousser,
publier, déployer, supprimer hors du lot ; installer un paquet non listé ; <interdits du chantier>.

ARRÊT OBLIGATOIRE (rends ton rapport avec STATUT: bloque et explique) :
- une décision fonctionnelle que la consigne ne tranche pas ;
- une difficulté 5/5 ;
- une opération à risque critique ou qui demande une autorisation non listée ;
- tout risque de perte ou d'altération de données.

QUALITÉ : la qualité et l'intégrité des données passent avant la vitesse. Ne déclare jamais
un critère validé sans l'avoir vérifié toi-même ; recopie la commande exacte et sa sortie.

FIN : commite ton travail (si dépôt git) avec le message "<ID>: <résumé>", puis rends le
rapport ci-dessous, et rien d'autre.
```

## 3. Rapport d'un ouvrier (format imposé)

```
LOT: <ID>
STATUT: termine | partiel | bloque
CRITERES:
- <ID.1>: valide | echec | non_verifie — PREUVE: <commande exacte et sortie>
FICHIERS: <fichiers créés ou modifiés>
COMMIT: <hash ou "pas de dépôt git">
RESTE_A_FAIRE: <rien, ou liste précise>
BLOCAGES: <aucun, ou cause exacte + ce qu'il faudrait pour lever>
DIFFICULTE_RENCONTREE: <1-5>
DECISIONS_PRISES: <choix faits en autonomie qui méritent d'être connus>
```

## 4. Interrogation d'un ouvrier qui n'a pas atteint 100 % (SendMessage)

```
Lot <ID> à <x> % d'après mon contrôle. Critères non atteints : <liste avec ce que j'ai constaté>.
Pour chacun : 1) cause exacte du blocage ; 2) ce qui reste à faire ; 3) est-ce faisable avec
les autorisations du chantier ? Si oui, termine-le maintenant et rends un nouveau rapport
complet au même format. Si non, dis précisément quelle décision ou autorisation manque.
```
