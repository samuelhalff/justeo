---
slug: "guides/creer-sarl-geneve"
lang: fr
page_type: guide
title: "Créer une Sàrl à Genève, des statuts au registre"
description: "Une Sàrl genevoise se fonde avec un capital d'au moins {{fact:co.sarl_capital_min}} entièrement libéré, des statuts, un acte notarié et l'inscription au registre."
h1: "Création d'une Sàrl à Genève"
intent: "informationnelle et commerciale : comprendre les étapes et le coût de la fondation d'une Sàrl à Genève"
primary_query: "créer une sàrl genève"
secondary_queries:
  - "fonder une sàrl suisse"
  - "capital minimum sàrl"
  - "coût création sàrl"
  - "inscription registre du commerce genève sàrl"
  - "sàrl ou sa"
internal_links:
  - { href: "/fr/services/creation-entreprise/", anchor: "création d'entreprise" }
  - { href: "/fr/outils/cout-creation-societe/?prestation=creation-entreprise", anchor: "estimer le coût de création" }
  - { href: "/fr/services/domiciliation/", anchor: "domiciliation" }
  - { href: "/fr/guides/tva-immatriculation/", anchor: "quand s'immatriculer à la TVA" }
  - { href: "/fr/guides/obligations-comptables-pme/", anchor: "obligations comptables" }
  - { href: "/fr/guides/premier-employe/", anchor: "engager votre premier salarié" }
  - { href: "/fr/contact/", anchor: "décrire votre projet" }
faq:
  - q: "Le capital d'une Sàrl peut-il être fixé en euros ?"
    a: "Le Code des obligations l'admet lorsque l'euro est la monnaie étrangère la plus importante pour l'activité : {{fact:co.sarl_capital_devise}} ({{fact:co.sarl_capital_devise|ref}})."
  - q: "Faut-il résider en Suisse pour être associé d'une Sàrl genevoise ?"
    a: "Les associés peuvent résider à l'étranger. La loi exige seulement que la société puisse être représentée par une personne domiciliée en Suisse, gérant ou directeur ({{fact:co.representation_domicile|ref}})."
  - q: "Les associés d'une Sàrl répondent-ils personnellement des dettes de la société ?"
    a: "Les dettes de la Sàrl sont en principe garanties par le seul actif social ({{fact:co.sarl_dettes_actif|ref}}). Les statuts peuvent toutefois imposer aux associés des versements supplémentaires ou des prestations accessoires, et les fondateurs et gérants répondent du dommage causé par une violation de leurs devoirs ({{fact:co.sarl_responsabilite_organes|ref}})."
date_published: "2026-12-21"
date_modified: "2026-12-25"
date_verification: "2026-12-21"
sources:
  - { titre: "Code des obligations (RS 220), art. 773 : capital social de la Sàrl", url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr#art_773", consulte_le: "2026-12-21" }
  - { titre: "Code des obligations, art. 777c : libération des apports", url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr#art_777c", consulte_le: "2026-12-21" }
  - { titre: "Code des obligations, art. 718 : représentation par une personne domiciliée en Suisse", url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr#art_718", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance sur les émoluments en matière de registre du commerce (OEmol-RC), annexe", url: "https://www.fedlex.admin.ch/eli/cc/2020/180/fr#annex_1", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance sur le registre du commerce (ORC), art. 117 : domicile", url: "https://www.fedlex.admin.ch/eli/cc/2007/686/fr#art_117", consulte_le: "2026-12-21" }
  - { titre: "Loi fédérale sur les droits de timbre (LT), art. 6", url: "https://www.fedlex.admin.ch/eli/cc/1974/11_11_11/fr#art_6", consulte_le: "2026-12-21" }
  - { titre: "Loi sur la transparence des personnes morales (LTPM), art. 9", url: "https://www.fedlex.admin.ch/eli/cc/2026/323/fr#art_9", consulte_le: "2026-12-21" }
  - { titre: "Règlement genevois sur les émoluments des notaires (REmNot), RSG E 6 05.03", url: "https://silgeneve.ch/legis/data/rsg_e6_05p03.htm", consulte_le: "2026-12-21" }
---

Vous pouvez fonder la Sàrl seul ({{fact:co.sarl_associe_unique|ref}}). En cas d’apport en espèces, versez le capital intégralement avant la signature chez le notaire. La société existe dès son inscription au registre du commerce.

Distinguez le capital à verser des frais de création.

| Poste | Montant |
|---|---|
| Capital à verser (pas un frais) | Au moins {{fact:co.sarl_capital_min}}, qui reste à la société |
| Frais officiels | Émolument de base du registre du commerce de {{fact:oemol.inscription_sarl}} ; aucun droit de timbre jusqu’à {{fact:lt.franchise}} de versements |
| Frais variables | Notaire selon le tarif cantonal, banque selon l’établissement |

Voir le [détail des frais officiels](#frais-officiels-de-creation-d-une-sarl) et l’[exemple de deux associés](#deux-associes-fondent-une-sarl-de-conseil-a-geneve).

## Comparaison entre Sàrl et SA

Dans les deux formes, seule la fortune de la société répond en principe des dettes sociales ({{fact:co.sarl_dettes_actif|ref}} pour la Sàrl). Elles diffèrent surtout par le capital exigé et par la circulation des participations.

| Critère | Sàrl | SA |
|---|---|---|
| Capital minimum | {{fact:co.sarl_capital_min}} | {{fact:co.sa_capital_min}} |
| Libération à la fondation | Totale | Au moins {{fact:co.sa_liberation_pct}} de chaque action et au moins {{fact:co.sa_liberation_montant}} au total |
| Fondateur unique | Possible | Possible ({{fact:co.sa_actionnaire_unique|ref}}) |
| Émolument de base de nouvelle inscription | {{fact:oemol.inscription_sarl}} | {{fact:oemol.inscription_sa}} |

La Sàrl demande moins de capital et convient à une activité portée par quelques associés qui travaillent dans l'entreprise. Si vous prévoyez de faire entrer des investisseurs ou de céder régulièrement des participations, la SA peut être plus adaptée, malgré son capital minimum plus élevé. La fiscalité des dirigeants et les projets à plusieurs années pèsent aussi dans le choix, qui se fait avant la rédaction des statuts.

## Rédiger les statuts {#preparation-des-statuts}

La première étape porte sur la raison de commerce. Le nom se distingue des raisons déjà inscrites et contient la forme juridique ; Zefix, le registre central des entreprises, sert à un premier contrôle.

Le but décrit l'activité et figure dans les statuts comme au registre du commerce. Un but formulé trop étroitement oblige plus tard à modifier les statuts.

Le capital est divisé en parts sociales, dont chaque associé souscrit une ou plusieurs. Les gérants dirigent et représentent la société, et au moins une personne domiciliée en Suisse, gérant ou directeur, doit pouvoir la représenter ({{fact:co.representation_domicile|ref}}).

Le siège est la commune politique inscrite dans les statuts ; le domicile est l'adresse à laquelle la société peut être jointe ({{fact:orc.siege_domicile|ref}}). Une société sans locaux propres peut avoir son domicile à l'adresse d'un tiers, dite adresse « c/o » (aux soins de). La réquisition comprend alors la déclaration du domiciliataire ({{fact:orc.domiciliataire|ref}}). La page [domiciliation](/fr/services/domiciliation/) décrit ce cas.

## Libérer le capital et apporter des biens {#liberation-du-capital-et-apports-en-nature}

En cas d'apport en espèces, le capital est versé sur un compte de consignation ouvert au nom de la société en formation auprès d'une banque. La banque délivre une attestation de dépôt, que le notaire utilise lors de la fondation. Une fois la société inscrite, ce montant finance son activité et figure à son bilan.

Un apport en nature (matériel, fonds de commerce, droits) est soumis à des formalités supplémentaires : contrat écrit, mention dans les statuts et rapport de fondation vérifié par un réviseur agréé ({{fact:co.apport_nature|ref}}). Cette vérification allonge les délais et s'ajoute aux frais de fondation.

## Signer l’acte devant le notaire {#acte-authentique-devant-notaire}

Les fondateurs, ou leurs représentants munis d'une procuration, comparaissent devant un notaire ({{fact:co.acte_authentique|ref}}). L'acte authentique constate la fondation, adopte les statuts, désigne les gérants et, le cas échéant, l'organe de révision. Le notaire prépare en général la réquisition au registre du commerce.

À Genève, ses émoluments pour un acte constitutif suivent un tarif cantonal : une part fixe {{fact:ge.notaire_emolument_fixe}} ({{fact:ge.notaire_emolument_fixe|ref}}), à laquelle s'ajoute {{fact:ge.notaire_emolument_proportionnel}} ({{fact:ge.notaire_emolument_proportionnel|ref}}). Le devis du notaire détaille ces montants et les autres postes qu'il facture.

## Inscrire la société au registre du commerce de Genève {#inscription-au-registre-du-commerce-de-geneve}

La réquisition est déposée au registre du commerce du canton de Genève, et la société acquiert la personnalité juridique par son inscription. L'émolument fédéral de base pour la nouvelle inscription est de {{fact:oemol.inscription_sarl}} ({{fact:oemol.inscription_sarl|ref}}). D'autres postes du tarif peuvent s'y ajouter selon les inscriptions demandées, et la facture de l'office fait foi. L'inscription est ensuite publiée dans la Feuille officielle suisse du commerce (FOSC).

Le droit de timbre d'émission est de {{fact:lt.droit_emission}}. Il se calcule sur {{fact:lt.base_calcul}} ({{fact:lt.base_calcul|ref}}). Les versements des associés jusqu'à {{fact:lt.franchise}} au total en sont exonérés ({{fact:lt.franchise|ref}}), si bien qu'une fondation au capital minimum sans prime d'émission importante échappe à ce droit.

## Frais officiels de création d'une Sàrl

Certains postes sont fixés par un tarif officiel, les autres dépendent du prestataire.

| Poste | Montant | Remarque |
|---|---|---|
| Capital à verser (pas un frais) | Au moins {{fact:co.sarl_capital_min}} | Reste la propriété de la société et figure à son bilan |
| Émolument du registre du commerce | {{fact:oemol.inscription_sarl}} | Émolument fédéral de base ; d'autres postes peuvent s'ajouter |
| Droit de timbre d'émission | Aucun jusqu'à {{fact:lt.franchise}} de versements, prime d'émission comprise | Au-delà, {{fact:lt.droit_emission}} |
| Notaire | Selon le tarif cantonal | Part fixe et part proportionnelle au capital ; devis du notaire |
| Banque | Selon la banque | Frais éventuels de compte de consignation |

Le [calculateur du coût de création](/fr/outils/cout-creation-societe/?prestation=creation-entreprise) additionne ces postes à partir de vos hypothèses.

{{offre:creation-sarl}}

## Deux associés fondent une Sàrl de conseil à Genève

Prenons deux associés qui fondent une Sàrl de conseil à Genève et souscrivent à parts égales le capital minimum de {{fact:co.sarl_capital_min}} en espèces.

1. Ils contrôlent la raison de commerce sur Zefix et rédigent le but.
2. L'un d'eux, domicilié à Genève, devient gérant avec signature individuelle, ce qui remplit la condition de représentation par une personne domiciliée en Suisse.
3. La banque leur remet l'attestation de dépôt une fois le capital versé sur le compte de consignation.
4. Ils signent l'acte de fondation chez le notaire, qui dépose la réquisition.
5. Le registre du commerce facture l'émolument de base de {{fact:oemol.inscription_sarl}}, plus les éventuels postes liés aux inscriptions demandées. Aucun droit de timbre n'est dû, les versements restant sous la franchise.
6. Une fois la société inscrite, elle annonce ses ayants droit économiques au registre de transparence et s'affilie à une caisse AVS pour les salaires des associés, qui décident à l'unanimité de renoncer au contrôle restreint pour les exercices suivants.

Le cas laisse de côté les conventions entre associés, les permis de travail et la fiscalité de la rémunération des associés.

## Obligations de la Sàrl après son inscription

### Registre de transparence

Après l'inscription, {{fact:ltpm.annonce_societe}} au registre fédéral de transparence dans un délai d'{{fact:ltpm.annonce_delai}} ({{fact:ltpm.annonce_delai|ref}}). Toute modification s'annonce ensuite dans un délai d'{{fact:ltpm.modification_delai}} dès le jour où la société en a connaissance ({{fact:ltpm.modification_delai|ref}}). La loi en exempte notamment {{fact:ltpm.exemptions}} ({{fact:ltpm.exemptions|ref}}). Cette annonce remplace l'ancienne liste interne prévue par le Code des obligations.

### Assurances sociales

La société s'affilie à une caisse de compensation AVS dès qu'elle verse des salaires, y compris à ses gérants ; l'assurance-accidents et la prévoyance professionnelle suivent selon le personnel. Le guide [engager votre premier salarié](/fr/guides/premier-employe/) décrit ces affiliations.

### TVA

L'assujettissement à la TVA dépend du chiffre d'affaires attendu et non de la forme juridique, comme l'explique le guide [quand s'immatriculer à la TVA](/fr/guides/tva-immatriculation/).

### Comptabilité et révision

La Sàrl tient une comptabilité complète et établit des comptes annuels ({{fact:co.compta_obligation|ref}}), que l'assemblée des associés approuve dans les {{fact:co.ag_delai}} qui suivent la clôture ({{fact:co.ag_delai|ref}}). Elle est en principe soumise à un contrôle restreint, c'est-à-dire une révision limitée de ses comptes par un réviseur agréé. Si l'effectif ne dépasse pas {{fact:co.opting_out_emplois}} en moyenne annuelle et que tous les associés y consentent, elle peut y renoncer pour les exercices futurs ({{fact:co.opting_out|ref}}). Le guide des [obligations comptables](/fr/guides/obligations-comptables-pme/) détaille ces règles.

## Sàrl ayant son siège dans le canton de Vaud

Les règles de fond sont fédérales : capital, libération, acte authentique, émoluments du registre et révision restent identiques. La réquisition est déposée au registre du commerce du canton de Vaud, et les démarches fiscales et sociales se font auprès des autorités vaudoises.

## Création d'une Sàrl accompagnée par Justeo

Nous préparons les statuts et les documents destinés à la banque pour la [création de votre Sàrl](/fr/services/creation-entreprise/). Notre forfait pour une Sàrl dont le siège est à Genève coûte {{tarif:creation.sarl.affichage}}, honoraires du notaire et émolument d’inscription au registre du commerce compris, pour au plus {{tarif:creation.sarl.fondateurs_max}} fondateurs personnes physiques et un capital minimum libéré en espèces. Les frais bancaires s’y ajoutent. Nos [tarifs de création](/fr/tarifs/#g-creation-entreprise) précisent les autres conditions du forfait. Après l’inscription, vous pouvez nous confier la comptabilité par mandat séparé.
