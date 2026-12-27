---
indexable: false
slug: "outils/coste-creacion-sociedad"
lang: es
page_type: outil
title: "Coste de creación de una Sàrl o una SA en Suiza"
description: "Calcule el coste de constituir una Sàrl o SA. Nuestra tarifa en Ginebra incluye escritura notarial e inscripción. Añada los gastos bancarios."
h1: "Coste de creación de una Sàrl o una SA"
intent: "informativa / herramienta: presupuestar la creación de una Sàrl o de una SA"
primary_query: "coste crear empresa en suiza"
secondary_queries:
  - "cuánto cuesta abrir una sàrl en ginebra"
  - "capital mínimo sociedad suiza"
  - "tasas registro mercantil suiza"
  - "crear sociedad anónima suiza coste"
internal_links:
  - { href: "/es/servicios/creacion-empresa/", anchor: "creación de empresa" }
  - { href: "/fr/guides/creer-sarl-geneve/", anchor: "constituir una Sàrl en Ginebra" }
  - { href: "/es/tarifas/", anchor: "tarifas" }
  - { href: "/es/contacto/", anchor: "describir su proyecto" }
faq: []
date_published: "2026-12-21"
date_modified: "2026-12-24"
date_verification: "2026-12-21"
parametres:
  - "fact:co.sarl_capital_min"
  - "fact:co.sarl_liberation"
  - "fact:co.sa_capital_min"
  - "fact:co.sa_liberation_pct"
  - "fact:co.sa_liberation_montant"
  - "fact:co.sa_liberation_min"
  - "fact:co.acte_authentique"
  - "fact:oemol.inscription_sarl"
  - "fact:oemol.inscription_sa"
  - "fact:oemol.inscription_ri"
  - "fact:oemol.inscription_succursale_ch"
  - "fact:oemol.inscription_succursale_etranger"
  - "fact:lt.droit_emission"
  - "fact:lt.franchise"
  - "fact:lt.base_calcul"
  - "fact:ge.notaire_emolument_fixe"
  - "fact:ge.notaire_emolument_proportionnel"
  - "tarif:creation.sarl, creation.sa (montant, affichage, inclus, exclus)"
sources:
  - { titre: "Code des obligations (CO), art. 621, 629, 632, 773, 777, 777c", url: "https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr", consulte_le: "2026-12-21" }
  - { titre: "Ordonnance sur les émoluments en matière de registre du commerce (OEmol-RC), annexe", url: "https://www.fedlex.admin.ch/eli/cc/2020/180/fr#annex_1", consulte_le: "2026-12-21" }
  - { titre: "Loi fédérale sur les droits de timbre (LT), art. 6 et 8", url: "https://www.fedlex.admin.ch/eli/cc/1974/11_11_11/fr#art_8", consulte_le: "2026-12-21" }
---

El cálculo distingue los gastos de constitución del capital aportado a la sociedad.

## Capital mínimo, tasas del registro mercantil e impuesto de timbre

**El capital.** No es un coste: se ingresa en la sociedad y figura en su balance.

- Sàrl: capital mínimo de {{fact:co.sarl_capital_min}} ({{fact:co.sarl_capital_min|ref}}), desembolsado íntegramente en la constitución ({{fact:co.sarl_liberation|ref}}).
- SA: capital mínimo de {{fact:co.sa_capital_min}} ({{fact:co.sa_capital_min|ref}}). En la constitución, cada acción debe estar desembolsada como mínimo en un {{fact:co.sa_liberation_pct}}, y el total desembolsado debe alcanzar al menos {{fact:co.sa_liberation_montant}} ({{fact:co.sa_liberation_min|ref}}). Ambas condiciones se aplican conjuntamente.

La calculadora advierte si el capital o el importe desembolsado son inferiores a estos mínimos.

**Las tasas básicas del registro mercantil (registre du commerce)** por una nueva inscripción, según el arancel federal ({{fact:oemol.inscription_sa|ref}}):

| Inscripción | Tasa |
|---|---|
| Sàrl | {{fact:oemol.inscription_sarl}} |
| SA | {{fact:oemol.inscription_sa}} |
| Empresa individual | {{fact:oemol.inscription_ri}} |
| Sucursal de una empresa suiza | {{fact:oemol.inscription_succursale_ch}} |
| Sucursal de una empresa extranjera | {{fact:oemol.inscription_succursale_etranger}} |

La factura de la oficina del registro mercantil da el importe definitivo.

**El impuesto de timbre de emisión (droit de timbre d'émission).** Asciende al {{fact:lt.droit_emission}} y se calcula sobre {{fact:lt.base_calcul}} ({{fact:lt.base_calcul|ref}}). Las aportaciones hasta {{fact:lt.franchise}} en total están exentas ({{fact:lt.franchise|ref}}). Una prima de emisión (agio) puede hacer exigible el impuesto aunque el capital nominal quede por debajo de la franquicia. El importe mostrado es un máximo.

**El notario.** La constitución de una Sàrl o de una SA se hace mediante escritura pública ({{fact:co.acte_authentique|ref}}). En Ginebra, el arancel notarial incluye una parte fija y otra proporcional al capital ({{fact:ge.notaire_emolument_fixe|ref}}). Si no elige nuestra tarifa fija, introduzca el presupuesto del notario. Sin ese importe, el total queda incompleto.

La tarifa de Ginebra incluye la escritura notarial y la inscripción. {{tarif:creation.sarl.fondateurs}}. Para una Sàrl, se desembolsan íntegramente {{fact:co.sarl_capital_min}} en efectivo. Para una SA, el capital suscrito es de {{fact:co.sa_capital_min}}, de los que se desembolsan al menos {{fact:co.sa_liberation_montant}} en efectivo.

Introduzca los gastos bancarios aparte. El cálculo añade el impuesto de timbre de emisión si procede. Para una sede en Vaud preparamos una oferta aparte. [Tarifas y condiciones](/es/tarifas/#g-creation-entreprise).

## Hipótesis sobre los gastos de notario y de banco

- Solo aportaciones dinerarias. Una aportación no dineraria sigue normas particulares (contrato, informe de constitución verificado) que añaden gastos no estimados aquí.
- Capital en francos suizos.
- Desembolso uniforme de todas las acciones de una SA.
- Constitución en Ginebra o en el cantón de Vaud ante un notario de su elección.

## Gastos no cubiertos por la estimación

- Legalización de documentos extranjeros.
- Suplemento del notario y del registro para un capital por encima del mínimo.
- Costes posteriores a la inscripción: contabilidad, nóminas, domiciliación.

La guía [constituir una Sàrl en Ginebra](/fr/guides/creer-sarl-geneve/) detalla las etapas.

## Cálculo local en el navegador

Los importes introducidos se quedan en su navegador, salvo si adjunta el resumen a una solicitud de presupuesto ([política de privacidad](/es/privacidad/)).

## Constitución de su sociedad

- [Constitución de sociedades](/es/servicios/creacion-empresa/)
- [Tarifas](/es/tarifas/)
- [Volver al resultado para solicitar una oferta escrita](#resultat)
