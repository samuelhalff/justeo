---
slug: "guides/premier-employe"
lang: fr
page_type: guide
title: "Charges sociales d'un premier salarié en Suisse"
description: "Avant la première journée de travail, vérifiez votre affiliation à une caisse AVS et assurez votre salarié contre les accidents professionnels."
h1: "Engager votre premier salarié"
intent: "informationnelle : connaître les démarches et charges sociales d'un premier engagement à Genève ou dans le canton de Vaud"
primary_query: "engager premier employé suisse"
secondary_queries:
  - "charges sociales employeur genève"
  - "assurances sociales employeur obligations"
  - "seuil lpp 2026"
  - "salaire minimum genève 2026"
  - "allocations familiales taux employeur genève"
internal_links:
  - { href: "/fr/services/salaires/", anchor: "confier la gestion des salaires" }
  - { href: "/fr/outils/charges-sociales/?prestation=salaires", anchor: "calculer les charges sociales" }
  - { href: "/fr/services/startups/", anchor: "startups" }
  - { href: "/fr/services/independants/", anchor: "indépendants" }
  - { href: "/fr/contact/", anchor: "décrire votre situation" }
faq:
  - q: "Le salaire minimum genevois s'applique-t-il à un stagiaire ou à un apprenti ?"
    a: "La loi genevoise exclut du salaire minimum {{fact:ge.salaire_minimum_exclus}}. Un stage qui ne relève pas de ces dispositifs reste soumis au minimum horaire."
  - q: "Les cotisations AVS sont-elles dues sur un très petit salaire ?"
    a: "Lorsque le salaire annuel versé par un employeur ne dépasse pas {{fact:avs.franchise_salaire_minime}}, les cotisations ne sont perçues qu'à la demande du salarié ({{fact:avs.franchise_salaire_minime|ref}}). Cette franchise ne vaut pas pour les personnes employées dans un ménage privé ni pour certains employeurs des secteurs culturels et des médias ; pour le personnel de maison, les salaires des jeunes restent toutefois exonérés, sauf demande, {{fact:avs.menage_jeunes}} ({{fact:avs.menage_jeunes|ref}})."
  - q: "À partir de quel âge un jeune salarié cotise-t-il à l'AVS ?"
    a: "Un salarié cotise à l'AVS, à l'AI et aux APG {{fact:avs.debut_cotisation_actifs}} ({{fact:avs.debut_cotisation_actifs|ref}}). La prévoyance professionnelle couvre les risques de décès et d'invalidité à partir du même âge, et l'épargne vieillesse commence {{fact:lpp.age_epargne}} ({{fact:lpp.age_epargne|ref}})."
date_published: "2026-12-21"
date_modified: "2026-12-22"
date_verification: "2026-12-21"
sources:
  - { titre: "Centre d'information AVS/AI, mémento 2.01 Cotisations salariales", url: "https://www.ahv-iv.ch/p/2.01.f", consulte_le: "2026-12-21" }
  - { titre: "Centre d'information AVS/AI, changements au 1er janvier 2027", url: "https://www.ahv-iv.ch/p/1.2027.f", consulte_le: "2026-12-21" }
  - { titre: "Loi sur l'assurance-accidents (LAA), RS 832.20", url: "https://www.fedlex.admin.ch/eli/cc/1982/1676_1676_1676/fr", consulte_le: "2026-12-21" }
  - { titre: "Loi sur la prévoyance professionnelle (LPP), RS 831.40", url: "https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/fr", consulte_le: "2026-12-21" }
  - { titre: "OCAS Genève, chiffres clés des assurances sociales", url: "https://www.ocas.ch/actualites/nouveautes-et-chiffres-cles-des-assurances-sociales-2026", consulte_le: "2026-12-21" }
  - { titre: "Conseil d'État genevois, taux allocations familiales et assurance maternité", url: "https://www.ge.ch/document/communique-hebdomadaire-du-conseil-etat-du-15-octobre-2025", consulte_le: "2026-12-21" }
  - { titre: "État de Genève, montant du salaire minimum", url: "https://www.ge.ch/appliquer-salaire-minimum-genevois/montant-calcul-du-salaire-minimum", consulte_le: "2026-12-21" }
  - { titre: "Caisse cantonale vaudoise de compensation, cotisations paritaires et allocations familiales", url: "https://www.caisseavsvaud.ch/Htdocs/Files/v/661c9d16899610f959c82cad63b6bd7d08478217dda7b668c8bc9ef690d9cf85.pdf/Portrait/Communiques/Notice-Cotisations-paritaires--allocations-familiales-2026.pdf", consulte_le: "2026-12-21" }
---

- AVS, AI et APG, part du salarié : {{fact:avs.taux_part_salarie}}
- Chômage, part du salarié jusqu’au plafond : {{fact:ac.taux_part}}
- Seuil d’entrée LPP : {{fact:lpp.seuil_entree@2026}} ({{fact:annee.reference@2026}}), {{fact:lpp.seuil_entree_2027}} ({{fact:annee.reference@2027}})
- Salaire minimum général à Genève : {{fact:ge.salaire_minimum@2026}} ({{fact:annee.reference@2026}}), {{fact:ge.salaire_minimum_2027}} ({{fact:annee.reference@2027}})

## Avant la première paie

- Vérifiez l’affiliation de l’entreprise à une caisse de compensation AVS et la couverture accidents dès l’entrée en fonction.
- Comparez le salaire annuel au seuil d’entrée LPP. Pour un contrat de moins d’un an, calculez le salaire sur une année entière.
- Vérifiez si vous devez retenir l’impôt à la source selon le domicile, le permis et la situation familiale.
- Contrôlez le minimum salarial applicable à votre branche et à votre canton.

Le décompte mensuel indique les retenues sur le salaire. En fin d’année, vous remettez au salarié son certificat de salaire pour sa déclaration d’impôt.

## Cotisations paritaires du premier pilier et de l'assurance-chômage

| Assurance | Salarié | Employeur |
|---|---|---|
| AVS | {{fact:avs.taux_avs_part}} | {{fact:avs.taux_avs_part}} |
| AI | {{fact:ai.taux_part}} | {{fact:ai.taux_part}} |
| APG | {{fact:apg.taux_part}} | {{fact:apg.taux_part}} |
| AVS, AI et APG | {{fact:avs.taux_part_salarie}} | {{fact:avs.taux_part_salarie}} |
| Assurance-chômage, jusqu'au plafond | {{fact:ac.taux_part}} | {{fact:ac.taux_part}} |

La part totale, salarié et employeur réunis, atteint {{fact:avs.taux_avs}} pour l’AVS, {{fact:ai.taux}} pour l’AI, {{fact:apg.taux}} pour les APG et {{fact:ac.taux_total}} pour l’assurance-chômage.

L'employeur retient la part du salarié sur le salaire et verse le tout à sa caisse de compensation.

Le plafond de l'assurance-chômage s'applique à chaque contrat de travail et se calcule au prorata si l'engagement dure moins d'une année : {{fact:ac.solidarite}}. Les cotisations AVS, AI et APG restent dues sur la totalité du salaire ({{fact:ac.solidarite|ref}}).

La caisse de compensation facture en outre des frais d'administration, dont le montant varie d'une caisse à l'autre. Selon le Centre d'information AVS/AI, {{fact:avs.changements_2027}}.

## Assurance-accidents obligatoire (LAA)

En règle générale, vous devez assurer chaque salarié en Suisse contre les accidents professionnels ({{fact:laa.obligation|ref}}). La couverture commence le jour où débute le rapport de travail ou dès que le salarié a droit à son salaire, au plus tard lorsqu’il part pour la première fois au travail ({{fact:laa.debut_couverture|ref}}).

La prime des accidents professionnels est à la charge de l’employeur. Celle des accidents non professionnels revient au salarié, sauf accord plus favorable ({{fact:laa.primes_repartition|ref}}). L'employeur verse la totalité des primes et déduit la part du salarié de son salaire.

Les accidents non professionnels sont couverts si le salarié travaille au moins {{fact:laa.anp_seuil}} chez le même employeur ({{fact:laa.anp_seuil|ref}}). En dessous, seuls les accidents professionnels sont couverts, et les accidents sur le trajet entre le domicile et le travail sont alors considérés comme professionnels ({{fact:laa.trajet_temps_partiel|ref}}).

Le salaire assuré est plafonné à {{fact:laa.gain_max}} par an ({{fact:laa.gain_max|ref}}). Les primes dépendent de l'assureur et du risque de l'activité.

## Seuils et bonifications de la prévoyance professionnelle (LPP)

### Seuil d'entrée et salaire déterminant

Le salaire annuel versé par un même employeur doit dépasser {{fact:lpp.seuil_entree@2026}} en {{fact:annee.reference@2026}} ou {{fact:lpp.seuil_entree_2027}} en {{fact:annee.reference@2027}} pour que la prévoyance professionnelle soit obligatoire. Un salaire égal au seuil ne suffit pas ({{fact:lpp.seuil_entree|ref}}).

### Engagements de moins d'une année

Pour un engagement de moins d'une année, le salaire déterminant est celui que le salarié obtiendrait s'il était occupé toute l'année ({{fact:lpp.annualisation|ref}}).

### Salariés non soumis à l'assurance obligatoire

**Contrats courts.** {{fact:lpp.contrat_court}}

**Activité accessoire.** {{fact:lpp.activite_accessoire}} ({{fact:lpp.exceptions_opp2|ref}})

### Salaire coordonné

Le salaire assuré, dit coordonné, est la part du salaire comprise entre la déduction de coordination et le salaire maximal.

| Montant | {{fact:annee.reference@2026}} | {{fact:annee.reference@2027}} |
|---|---|---|
| Seuil d'entrée | {{fact:lpp.seuil_entree@2026}} | {{fact:lpp.seuil_entree_2027}} |
| Déduction de coordination | {{fact:lpp.deduction_coordination@2026}} | {{fact:lpp.deduction_coordination_2027}} |
| Salaire annuel maximal pris en compte | {{fact:lpp.salaire_max@2026}} | {{fact:lpp.salaire_max_2027}} |
| Salaire coordonné minimal | {{fact:lpp.salaire_coordonne_min@2026}} | {{fact:lpp.salaire_coordonne_min_2027}} |

### Âges d'assurance et bonifications de vieillesse

Le salarié est assuré pour les risques de décès et d'invalidité {{fact:lpp.age_risque}}, et pour la vieillesse {{fact:lpp.age_epargne}} ({{fact:lpp.age_risque|ref}}).

La bonification minimale dépend de l’âge et se calcule en pourcentage du salaire coordonné ({{fact:lpp.bonif_25_34|ref}}).

| Âge | Bonification |
|---|---|
| {{fact:lpp.tranche_25_34}} | {{fact:lpp.bonif_25_34}} |
| {{fact:lpp.tranche_35_44}} | {{fact:lpp.bonif_35_44}} |
| {{fact:lpp.tranche_45_54}} | {{fact:lpp.bonif_45_54}} |
| {{fact:lpp.tranche_55_65}} | {{fact:lpp.bonif_55_65}} |

L'employeur finance {{fact:lpp.repartition_cotisations}} des cotisations de prévoyance de l'ensemble de ses salariés ({{fact:lpp.repartition_cotisations|ref}}). Le règlement de l'institution choisie fixe le montant et la répartition exacte, et peut prévoir des prestations plus étendues que le minimum légal.

## Allocations familiales et assurance maternité à Genève

À Genève, toutes les caisses appliquent un taux unique de {{fact:ge.af_taux}} pour les allocations familiales, à la charge de l'employeur seul ({{fact:ge.af_taux|ref}}). Le bordereau de la caisse indique les éventuels autres postes.

L'assurance maternité cantonale prélève {{fact:ge.amat_taux_total}} du salaire, répartis entre le salarié et l'employeur à raison de {{fact:ge.amat_taux_part}} chacun ({{fact:ge.amat_taux|ref}}).

Les familles reçoivent une allocation pour enfant de {{fact:ge.af_enfant}}, une allocation de formation professionnelle de {{fact:ge.af_formation}} et une allocation de naissance ou d'accueil de {{fact:ge.af_naissance}}, avec un supplément dès le troisième enfant.

## Contributions patronales dans le canton de Vaud

Dans le canton de Vaud, le taux des allocations familiales dépend de la caisse à laquelle l'employeur est affilié. À la Caisse cantonale vaudoise de compensation, il est de {{fact:vd.af_taux_ccvd}}, à la charge de l'employeur. La même caisse perçoit {{fact:vd.accueil_jour_ccvd}} pour l'accueil de jour des enfants et {{fact:vd.frais_af_ccvd}} de participation aux frais d'administration, soit {{fact:vd.total_employeur_ccvd}} au total à la charge de l'employeur avec la formation professionnelle ({{fact:vd.total_employeur_ccvd|ref}}). Les autres caisses fixent leurs propres taux.

La cotisation aux PC Familles et à la rente-pont se partage entre le salarié et l'employeur, à raison de {{fact:vd.pcfam_part}} chacun ({{fact:vd.pcfam_part|ref}}). Le Fonds cantonal de formation professionnelle (FONPRO) prélève {{fact:vd.fonpro}}, à la charge de l'employeur ({{fact:vd.fonpro|ref}}).

L'allocation pour enfant vaudoise est de {{fact:vd.af_enfant_1_2}} pour le premier et le deuxième enfant et de {{fact:vd.af_enfant_3}} dès le troisième. L'allocation de formation est de {{fact:vd.af_formation_1_2}}, puis de {{fact:vd.af_formation_3}}, et l'allocation de naissance de {{fact:vd.af_naissance}}.

Le droit fédéral fixe des montants minimaux, que les cantons peuvent dépasser : {{fact:ch.af_min_enfant}} pour l'allocation pour enfant et {{fact:ch.af_min_formation}} pour l'allocation de formation ({{fact:ch.af_minimum|ref}}).

## Retenue de l'impôt à la source par l'employeur

Les salariés étrangers domiciliés en Suisse sans permis d'établissement sont imposés à la source, de même que, en principe, les salariés domiciliés à l'étranger ({{fact:is.champ|ref}}). Le domicile et la situation familiale comptent donc autant que le permis. L'employeur retient l'impôt sur chaque salaire selon le barème cantonal, le verse à l'administration fiscale et remet au salarié une attestation.

La loi exclut de l'imposition à la source {{fact:is.exception_epoux}} ({{fact:is.exception_epoux|ref}}).

Les frontaliers domiciliés en France relèvent de deux régimes selon le canton de travail. À Genève, ils sont imposés à la source ({{fact:ge.frontaliers_regime|ref}}), comme le détaille le guide [frontaliers et quasi-résidents](/fr/guides/frontaliers-quasi-residents-geneve/). Dans le canton de Vaud, ils sont {{fact:vd.frontaliers_france}} ({{fact:vd.frontaliers_france|ref}}).

## Salaire minimum cantonal à Genève

À Genève, le salaire minimum brut passe de {{fact:ge.salaire_minimum@2026}} en {{fact:annee.reference@2026}} à {{fact:ge.salaire_minimum_2027}} en {{fact:annee.reference@2027}}. Les secteurs de l’agriculture et de la floriculture ont des minima différents. Pour le personnel payé à l’heure, les indemnités de vacances et de jours fériés s’ajoutent au minimum ({{fact:ge.salaire_minimum_vacances|ref}}).

Dans le canton de Vaud, {{fact:vd.salaire_minimum_principe}} ({{fact:vd.salaire_minimum_principe|ref}}). Des conventions collectives de travail peuvent néanmoins imposer des salaires minimaux dans certaines branches.

## Salariés ayant atteint l'âge de référence

Pour un salarié qui a atteint l'âge de référence, les cotisations AVS, AI et APG ne portent que sur la part du salaire qui dépasse {{fact:avs.franchise_retraite}} par an et par employeur ({{fact:avs.franchise_retraite|ref}}), soit {{fact:avs.franchise_retraite_mois}} par mois. La franchise s'applique {{fact:avs.franchise_retraite_debut}}.

Le salarié peut y renoncer en le communiquant à chaque employeur, au plus tard lors du paiement du premier salaire après l'âge de référence ou du premier salaire d'une nouvelle année civile ({{fact:avs.franchise_retraite_renonciation|ref}}). Aucune cotisation de chômage n'est due {{fact:ac.fin_age_reference}} ({{fact:ac.fin_age_reference|ref}}).

## Calcul des retenues sur un salaire mensuel genevois

En {{fact:annee.reference@2026}}, une Sàrl genevoise engage à plein temps une salariée domiciliée à Genève et titulaire d’un permis d’établissement. Dans cet exemple, son salaire brut de {{fact:exemple.salaire_ge}} par mois la place au-dessus du seuil LPP et sous le plafond de l’assurance-chômage.

| Retenue | Taux | Par mois |
|---|---|---|
| AVS, AI et APG | {{fact:avs.taux_part_salarie@2026}} | {{fact:exemple.retenue_avs}} |
| Chômage | {{fact:ac.taux_part@2026}} | {{fact:exemple.retenue_ac}} |
| Maternité (GE) | {{fact:ge.amat_taux_part@2026}} | {{fact:exemple.retenue_amat}} |

Pour obtenir le salaire net, il reste notamment à déduire la part de prévoyance professionnelle et, le cas échéant, la prime d’accidents non professionnels. La Sàrl paie les mêmes montants que la salariée pour les assurances du tableau et verse en plus {{fact:ge.af_taux@2026}} pour les allocations familiales.

Pour calculer le coût pour l’employeur, indiquez aussi les frais de caisse et la prime d’assurance-accidents dans le [calculateur de charges sociales](/fr/outils/charges-sociales/?prestation=salaires). Pour le coût total d’une première embauche en 2027, avec un lien à partager, utilisez le calculateur [combien coûte mon premier employé en 2027](/fr/outils/cout-premier-employe/?prestation=salaires).

## Gestion des salaires confiée à Justeo

Nous vérifions si vous devez affilier votre salarié à une caisse de pension ou retenir l’impôt à la source. Si vous nous confiez la [gestion des salaires](/fr/services/salaires/), nous préparons les fiches mensuelles et le certificat annuel.
