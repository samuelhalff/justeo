import type { Locale } from "@/lib/site";

/* Textes des petits écrans fictifs de l'accueil et des pages de prestations (./maquettes.tsx), dans les 5 langues.
   Données inventées (société, personnes, montants, dates) ; libellés d'interface repris de l'espace client réel quand
   l'écran le reproduit (accueil, comptabilité, salaires). L'écran TVA est une frise du mandat (pages services) et l'écran
   de rapprochement bancaire un schéma générique : ni l'un ni l'autre ne prétend être une capture de l'espace client ou
   d'un logiciel tiers. Montants en nombres, mis en forme au rendu (src/lib/prix.ts). Le logiciel n'est jamais nommé. */
export type TextesMaquettes = {
  accueil: { alt: string; altCourt: string; legende: string; lien: string; titre: string; sous: string; lignes: string[]; attendu: string; recu: string; comptes: string; avant: string; apres: string };
  compta: {
    alt: string; legende: string; titre: string; fournisseurs: string; fournisseur: { n: string; s: string; m: number };
    recu: string; chez: string; comptabilise: string; releves: string; releve: string; lu: string; transmis: string; envoyer: string;
    pret: string; periode: string; direPret: string; merci: string;
  };
  salaires: {
    alt: string; legende: string; titre: string; desc: string; colPers: string; colEntree: string; colCanton: string;
    pers: { n: string; e: string; c: string }[]; fiches: string; mois: string[]; congesT: string; conges: string; congesV: string;
  };
  tva: { alt: string; legende: string; titre: string; enCours: string; depose: string; delai: string; etapes: { n: string; d: string }[] };
  odoo: { alt: string; legende: string; titre: string; sous: string; lignes: { d: string; n: string; m: number; doc: string }[]; aRapprocher: string; rapproche: string; total: string };
};

/* Cas fictifs communs : Atelier Rhône Sàrl ; TVA du 4e trimestre 2026, période close le 31.12.2026 (délai calculé au
   rendu depuis le fait tva.delai_decompte) ; montants en CHF. */
export const PERIODE_TVA_FIN = "2026-12-31";
export const TVA_DUE = 4812.35;

const fr: TextesMaquettes = {
  accueil: {
    alt: "Écran fictif d’un dossier client : le relevé bancaire, les factures fournisseurs et l’inventaire de décembre 2026 passent de « À envoyer » à « Reçu », puis la déclaration fiscale 2026 de la société passe en cours.",
    altCourt: "Écran fictif d’un dossier client : le relevé bancaire de décembre 2026 passe de « À envoyer » à « Reçu », puis la déclaration fiscale 2026 de la société passe en cours.",
    legende: "Exemple fictif de notre espace client.",
    lien: "Découvrir l’espace client",
    titre: "Votre dossier",
    sous: "Pièces de décembre 2026",
    lignes: ["Relevé bancaire", "Factures fournisseurs", "Inventaire au 31 décembre"],
    attendu: "À envoyer",
    recu: "Reçu",
    comptes: "Déclaration fiscale 2026",
    avant: "À faire",
    apres: "En cours",
  },
  compta: {
    alt: "Écran fictif de la comptabilité : une facture fournisseur passe de reçue à comptabilisée, le relevé bancaire de janvier 2027 est lu puis transmis, et la période de janvier est signalée prête à boucler.",
    legende: "Module que nous activons dans votre espace selon le mandat.",
    titre: "Votre comptabilité",
    fournisseurs: "Factures fournisseurs",
    fournisseur: { n: "Bois et Placage Sàrl", s: "envoyée par vous le 14 janvier 2027", m: 2918.75 },
    recu: "Reçu", chez: "Chez votre comptable", comptabilise: "Comptabilisé",
    releves: "Relevés bancaires",
    releve: "releve-2027-01.xml · CAMT.053",
    lu: "52 transactions lues · Le fichier est cohérent.",
    transmis: "Relevé transmis",
    envoyer: "Envoyer ce relevé",
    pret: "Prêt à boucler",
    periode: "Période : janvier 2027",
    direPret: "Nous dire que c’est prêt",
    merci: "Période signalée",
  },
  salaires: {
    alt: "Écran fictif de la paie d’Atelier Rhône Sàrl : trois employés, puis la fiche de salaire de janvier 2027 de Léa Fontaine qui s’ajoute à ses fiches, avec son solde de vacances.",
    legende: "Chaque employé peut aussi recevoir son propre accès.",
    titre: "Paie",
    desc: "Vos employés, leur rémunération et le solde de leurs congés.",
    colPers: "Personne", colEntree: "Entrée", colCanton: "Canton",
    pers: [
      { n: "Léa Fontaine", e: "1er mars 2024", c: "Genève" },
      { n: "Marco Bianchi", e: "15 août 2025", c: "Genève" },
      { n: "Inès Moreau", e: "4 janvier 2027", c: "Vaud" },
    ],
    fiches: "Fiches de salaire · Léa Fontaine",
    mois: ["Janvier 2027", "Décembre 2026"],
    congesT: "Congés restants", conges: "Vacances", congesV: "18 jours restants",
  },
  tva: {
    alt: "Frise fictive du décompte TVA du 4e trimestre 2026 : pièces reçues, décompte établi, validé par le client puis déposé en ligne avant le délai légal.",
    legende: "Délai légal : {{fact:tva.delai_decompte}} après la fin de la période ({{fact:tva.delai_decompte|ref}}).",
    titre: "Décompte TVA · 4e trimestre 2026",
    enCours: "En cours", depose: "Déposé", delai: "Délai",
    etapes: [
      { n: "Pièces reçues", d: "26 janvier 2027" },
      { n: "Décompte établi", d: "TVA due {m}" },
      { n: "Validé par vous", d: "9 février 2027" },
      { n: "Déposé en ligne", d: "10 février 2027" },
    ],
  },
  odoo: {
    alt: "Schéma fictif d’un rapprochement bancaire : quatre lignes d’un relevé CAMT.053 de janvier 2027, chacune rapprochée d’une facture ou d’une écriture.",
    legende: "Rapprochement bancaire, schéma simplifié.",
    titre: "Rapprochement bancaire",
    sous: "Relevé CAMT.053 · janvier 2027",
    lignes: [
      { d: "8 janv.", n: "Virement Boulangerie Favre", m: 1250, doc: "Facture 2027-003" },
      { d: "12 janv.", n: "QR-facture Garage des Acacias", m: -386.4, doc: "Facture fournisseur" },
      { d: "15 janv.", n: "Loyer de l’atelier", m: -2400, doc: "Charges de locaux" },
      { d: "31 janv.", n: "Frais de tenue de compte", m: -12, doc: "Frais bancaires" },
    ],
    aRapprocher: "À rapprocher", rapproche: "Rapproché",
    total: "4 sur 4 rapprochées",
  },
};

const en: TextesMaquettes = {
  accueil: {
    alt: "Fictional client file: the December 2026 bank statement, supplier invoices and stock count move from “To send” to “Received”, then the company’s 2026 tax return moves to “In progress”.",
    altCourt: "Fictional client file: the December 2026 bank statement moves from “To send” to “Received”, then the company’s 2026 tax return moves to “In progress”.",
    legende: "Fictional example of our client portal.",
    lien: "Discover the client portal",
    titre: "Your file",
    sous: "December 2026 documents",
    lignes: ["Bank statement", "Supplier invoices", "Stock count at 31 December"],
    attendu: "To send",
    recu: "Received",
    comptes: "2026 tax return",
    avant: "To do",
    apres: "In progress",
  },
  compta: {
    alt: "Fictitious accounting screen: a supplier invoice moves from received to booked, the January 2027 bank statement is read then sent, and January is reported ready to close.",
    legende: "A module we switch on in your client portal, depending on the engagement.",
    titre: "Your accounting",
    fournisseurs: "Supplier invoices",
    fournisseur: { n: "Bois et Placage Sàrl", s: "sent by you on 14 January 2027", m: 2918.75 },
    recu: "Received", chez: "With your accountant", comptabilise: "Booked",
    releves: "Bank statements",
    releve: "statement-2027-01.xml · CAMT.053",
    lu: "52 transactions read · The file is consistent.",
    transmis: "Statement sent",
    envoyer: "Send this statement",
    pret: "Ready to close",
    periode: "Period: January 2027",
    direPret: "Tell us it is ready",
    merci: "Marked as ready",
  },
  salaires: {
    alt: "Fictitious payroll screen of Atelier Rhône Sàrl: three employees, then Léa Fontaine’s January 2027 payslip added to her payslips, with her holiday balance.",
    legende: "Each employee can also get their own access.",
    titre: "Payroll",
    desc: "Your people, what they are paid and what leave they have left.",
    colPers: "Person", colEntree: "Started", colCanton: "Canton",
    pers: [
      { n: "Léa Fontaine", e: "1 March 2024", c: "Geneva" },
      { n: "Marco Bianchi", e: "15 August 2025", c: "Geneva" },
      { n: "Inès Moreau", e: "4 January 2027", c: "Vaud" },
    ],
    fiches: "Payslips · Léa Fontaine",
    mois: ["January 2027", "December 2026"],
    congesT: "Leave left", conges: "Holidays", congesV: "18 days left",
  },
  tva: {
    alt: "Fictitious timeline of the VAT return for Q4 2026: documents received, return prepared, approved by the client, then filed online before the legal deadline.",
    legende: "Legal deadline: {{fact:tva.delai_decompte}} after the end of the period ({{fact:tva.delai_decompte|ref}}).",
    titre: "VAT return · Q4 2026",
    enCours: "In progress", depose: "Filed", delai: "Deadline",
    etapes: [
      { n: "Documents received", d: "26 January 2027" },
      { n: "Return prepared", d: "VAT due {m}" },
      { n: "Approved by you", d: "9 February 2027" },
      { n: "Filed online", d: "10 February 2027" },
    ],
  },
  odoo: {
    alt: "Fictitious diagram of a bank reconciliation: four lines of a January 2027 CAMT.053 statement, each matched to an invoice or an entry.",
    legende: "A diagram, not a screenshot.",
    titre: "Bank reconciliation",
    sous: "CAMT.053 statement · January 2027",
    lignes: [
      { d: "8 Jan", n: "Transfer Boulangerie Favre", m: 1250, doc: "Invoice 2027-003" },
      { d: "12 Jan", n: "QR-bill Garage des Acacias", m: -386.4, doc: "Supplier invoice" },
      { d: "15 Jan", n: "Workshop rent", m: -2400, doc: "Premises costs" },
      { d: "31 Jan", n: "Account fees", m: -12, doc: "Bank charges" },
    ],
    aRapprocher: "To match", rapproche: "Matched",
    total: "4 of 4 matched",
  },
};

const de: TextesMaquettes = {
  accueil: {
    alt: "Fiktives Kundendossier: Kontoauszug, Lieferantenrechnungen und Inventar Dezember 2026 wechseln von «Zu senden» zu «Erhalten», danach ist die Steuererklärung 2026 der Gesellschaft «In Arbeit».",
    altCourt: "Fiktives Kundendossier: Der Kontoauszug Dezember 2026 wechselt von «Zu senden» zu «Erhalten», danach ist die Steuererklärung 2026 der Gesellschaft «In Arbeit».",
    legende: "Fiktives Beispiel aus unserem Kundenportal.",
    lien: "Kundenportal entdecken",
    titre: "Ihr Dossier",
    sous: "Belege Dezember 2026",
    lignes: ["Kontoauszug", "Lieferantenrechnungen", "Inventar per 31. Dezember"],
    attendu: "Zu senden",
    recu: "Erhalten",
    comptes: "Steuererklärung 2026",
    avant: "Offen",
    apres: "In Arbeit",
  },
  compta: {
    alt: "Fiktiver Buchhaltungsbildschirm: Eine Lieferantenrechnung wechselt von erhalten zu verbucht, der Kontoauszug Januar 2027 wird gelesen und übermittelt, und der Januar wird als abschlussbereit gemeldet.",
    legende: "Ein Modul, das wir je nach Mandat in Ihrem Kundenportal aktivieren.",
    titre: "Ihre Buchhaltung",
    fournisseurs: "Lieferantenrechnungen",
    fournisseur: { n: "Bois et Placage Sàrl", s: "von Ihnen gesendet am 14. Januar 2027", m: 2918.75 },
    recu: "Erhalten", chez: "Bei Ihrem Buchhalter", comptabilise: "Verbucht",
    releves: "Kontoauszüge",
    releve: "auszug-2027-01.xml · CAMT.053",
    lu: "52 Transaktionen gelesen · Die Datei ist stimmig.",
    transmis: "Auszug übermittelt",
    envoyer: "Diesen Auszug senden",
    pret: "Bereit zum Abschluss",
    periode: "Periode: Januar 2027",
    direPret: "Uns mitteilen, dass alles bereit ist",
    merci: "Als bereit gemeldet",
  },
  salaires: {
    alt: "Fiktiver Lohnbildschirm von Atelier Rhône Sàrl: drei Mitarbeitende, dann kommt die Lohnabrechnung Januar 2027 von Léa Fontaine zu ihren Abrechnungen hinzu, mit ihrem Feriensaldo.",
    legende: "Alle Mitarbeitenden können auch einen eigenen Zugang erhalten.",
    titre: "Lohn",
    desc: "Ihre Mitarbeitenden, ihre Vergütung und ihr Feriensaldo.",
    colPers: "Person", colEntree: "Eintritt", colCanton: "Kanton",
    pers: [
      { n: "Léa Fontaine", e: "1. März 2024", c: "Genf" },
      { n: "Marco Bianchi", e: "15. August 2025", c: "Genf" },
      { n: "Inès Moreau", e: "4. Januar 2027", c: "Waadt" },
    ],
    fiches: "Lohnabrechnungen · Léa Fontaine",
    mois: ["Januar 2027", "Dezember 2026"],
    congesT: "Verbleibende Freitage", conges: "Ferien", congesV: "18 Tage verbleibend",
  },
  tva: {
    alt: "Fiktiver Ablauf der MWST-Abrechnung für das 4. Quartal 2026: Belege erhalten, Abrechnung erstellt, vom Kunden freigegeben und vor Ablauf der gesetzlichen Frist online eingereicht.",
    legende: "Einzureichen innert {{fact:tva.delai_decompte}} nach Ende der Periode ({{fact:tva.delai_decompte|ref}}).",
    titre: "MWST-Abrechnung · 4. Quartal 2026",
    enCours: "In Bearbeitung", depose: "Eingereicht", delai: "Frist",
    etapes: [
      { n: "Belege erhalten", d: "26. Januar 2027" },
      { n: "Abrechnung erstellt", d: "MWST geschuldet {m}" },
      { n: "Von Ihnen freigegeben", d: "9. Februar 2027" },
      { n: "Online eingereicht", d: "10. Februar 2027" },
    ],
  },
  odoo: {
    alt: "Fiktives Schema eines Bankabgleichs: vier Zeilen eines CAMT.053-Auszugs vom Januar 2027, jede einer Rechnung oder Buchung zugeordnet.",
    legende: "Ein Schema, kein Bildschirmfoto.",
    titre: "Bankabgleich",
    sous: "CAMT.053-Auszug · Januar 2027",
    lignes: [
      { d: "8. Jan.", n: "Überweisung Boulangerie Favre", m: 1250, doc: "Rechnung 2027-003" },
      { d: "12. Jan.", n: "QR-Rechnung Garage des Acacias", m: -386.4, doc: "Lieferantenrechnung" },
      { d: "15. Jan.", n: "Miete Werkstatt", m: -2400, doc: "Raumaufwand" },
      { d: "31. Jan.", n: "Kontoführungsgebühr", m: -12, doc: "Bankspesen" },
    ],
    aRapprocher: "Offen", rapproche: "Abgeglichen",
    total: "4 von 4 abgeglichen",
  },
};

const es: TextesMaquettes = {
  accueil: {
    alt: "Expediente ficticio de un cliente: el extracto bancario, las facturas de proveedores y el inventario de diciembre de 2026 pasan de «Por enviar» a «Recibido»; después, la declaración de impuestos 2026 de la sociedad pasa a «En curso».",
    altCourt: "Expediente ficticio de un cliente: el extracto bancario de diciembre de 2026 pasa de «Por enviar» a «Recibido»; después, la declaración de impuestos 2026 de la sociedad pasa a «En curso».",
    legende: "Ejemplo ficticio de nuestra área de clientes.",
    lien: "Descubrir el área de clientes",
    titre: "Su expediente",
    sous: "Documentos de diciembre de 2026",
    lignes: ["Extracto bancario", "Facturas de proveedores", "Inventario al 31 de diciembre"],
    attendu: "Por enviar",
    recu: "Recibido",
    comptes: "Declaración de impuestos 2026",
    avant: "Pendiente",
    apres: "En curso",
  },
  compta: {
    alt: "Pantalla ficticia de la contabilidad: una factura de proveedor pasa de recibida a contabilizada, el extracto bancario de enero de 2027 se lee y se envía, y enero se señala listo para cerrar.",
    legende: "Módulo que activamos en su área de cliente según el mandato.",
    titre: "Su contabilidad",
    fournisseurs: "Facturas de proveedores",
    fournisseur: { n: "Bois et Placage Sàrl", s: "enviada por usted el 14 de enero de 2027", m: 2918.75 },
    recu: "Recibida", chez: "En manos de su contable", comptabilise: "Contabilizada",
    releves: "Extractos bancarios",
    releve: "extracto-2027-01.xml · CAMT.053",
    lu: "52 transacciones leídas · El archivo es coherente.",
    transmis: "Extracto enviado",
    envoyer: "Enviar este extracto",
    pret: "Listo para cerrar",
    periode: "Periodo: enero de 2027",
    direPret: "Avisarnos de que está listo",
    merci: "Marcado como listo",
  },
  salaires: {
    alt: "Pantalla ficticia de las nóminas de Atelier Rhône Sàrl: tres empleados; luego la nómina de enero de 2027 de Léa Fontaine se añade a sus nóminas, con su saldo de vacaciones.",
    legende: "Cada empleado puede recibir también su propio acceso.",
    titre: "Nóminas",
    desc: "Sus empleados, su remuneración y el saldo de sus vacaciones.",
    colPers: "Persona", colEntree: "Alta", colCanton: "Cantón",
    pers: [
      { n: "Léa Fontaine", e: "1 de marzo de 2024", c: "Ginebra" },
      { n: "Marco Bianchi", e: "15 de agosto de 2025", c: "Ginebra" },
      { n: "Inès Moreau", e: "4 de enero de 2027", c: "Vaud" },
    ],
    fiches: "Nóminas · Léa Fontaine",
    mois: ["Enero de 2027", "Diciembre de 2026"],
    congesT: "Días libres restantes", conges: "Vacaciones", congesV: "Quedan 18 días",
  },
  tva: {
    alt: "Cronología ficticia de la declaración de IVA del 4.º trimestre de 2026: documentos recibidos, declaración preparada, validada por el cliente y presentada en línea antes del plazo legal.",
    legende: "Plazo legal: {{fact:tva.delai_decompte}} tras el fin del periodo ({{fact:tva.delai_decompte|ref}}).",
    titre: "Declaración de IVA · 4.º trimestre de 2026",
    enCours: "En curso", depose: "Presentada", delai: "Plazo",
    etapes: [
      { n: "Documentos recibidos", d: "26 de enero de 2027" },
      { n: "Declaración preparada", d: "IVA a pagar {m}" },
      { n: "Validada por usted", d: "9 de febrero de 2027" },
      { n: "Presentada en línea", d: "10 de febrero de 2027" },
    ],
  },
  odoo: {
    alt: "Esquema ficticio de una conciliación bancaria: cuatro líneas de un extracto CAMT.053 de enero de 2027, cada una conciliada con una factura o un asiento.",
    legende: "Un esquema, no una captura de pantalla.",
    titre: "Conciliación bancaria",
    sous: "Extracto CAMT.053 · enero de 2027",
    lignes: [
      { d: "8 ene.", n: "Transferencia Boulangerie Favre", m: 1250, doc: "Factura 2027-003" },
      { d: "12 ene.", n: "Factura QR Garage des Acacias", m: -386.4, doc: "Factura de proveedor" },
      { d: "15 ene.", n: "Alquiler del taller", m: -2400, doc: "Gastos de local" },
      { d: "31 ene.", n: "Comisión de mantenimiento", m: -12, doc: "Gastos bancarios" },
    ],
    aRapprocher: "Por conciliar", rapproche: "Conciliada",
    total: "4 de 4 conciliadas",
  },
};

const pt: TextesMaquettes = {
  accueil: {
    alt: "Processo fictício de um cliente: o extrato bancário, as faturas de fornecedores e o inventário de dezembro de 2026 passam de «A enviar» a «Recebido»; depois, a declaração fiscal de 2026 da sociedade passa a «Em curso».",
    altCourt: "Processo fictício de um cliente: o extrato bancário de dezembro de 2026 passa de «A enviar» a «Recebido»; depois, a declaração fiscal de 2026 da sociedade passa a «Em curso».",
    legende: "Exemplo fictício da nossa área de cliente.",
    lien: "Conhecer a área de cliente",
    titre: "O seu processo",
    sous: "Documentos de dezembro de 2026",
    lignes: ["Extrato bancário", "Faturas de fornecedores", "Inventário a 31 de dezembro"],
    attendu: "A enviar",
    recu: "Recebido",
    comptes: "Declaração fiscal de 2026",
    avant: "Por fazer",
    apres: "Em curso",
  },
  compta: {
    alt: "Ecrã fictício da contabilidade: uma fatura de fornecedor passa de recebida a contabilizada, o extrato bancário de janeiro de 2027 é lido e enviado, e janeiro é assinalado como pronto para encerrar.",
    legende: "Módulo que ativamos na sua área de cliente conforme o mandato.",
    titre: "A sua contabilidade",
    fournisseurs: "Faturas de fornecedores",
    fournisseur: { n: "Bois et Placage Sàrl", s: "enviada por si a 14 de janeiro de 2027", m: 2918.75 },
    recu: "Recebida", chez: "Com o seu contabilista", comptabilise: "Contabilizada",
    releves: "Extratos bancários",
    releve: "extrato-2027-01.xml · CAMT.053",
    lu: "52 transações lidas · O ficheiro é coerente.",
    transmis: "Extrato enviado",
    envoyer: "Enviar este extrato",
    pret: "Pronto para encerrar",
    periode: "Período: janeiro de 2027",
    direPret: "Avisar-nos de que está pronto",
    merci: "Marcado como pronto",
  },
  salaires: {
    alt: "Ecrã fictício dos salários da Atelier Rhône Sàrl: três colaboradores; depois o recibo de vencimento de janeiro de 2027 de Léa Fontaine junta-se aos seus recibos, com o saldo de férias.",
    legende: "Cada colaborador pode também receber o seu próprio acesso.",
    titre: "Salários",
    desc: "Os seus colaboradores, a remuneração e o saldo de férias.",
    colPers: "Pessoa", colEntree: "Entrada", colCanton: "Cantão",
    pers: [
      { n: "Léa Fontaine", e: "1 de março de 2024", c: "Genebra" },
      { n: "Marco Bianchi", e: "15 de agosto de 2025", c: "Genebra" },
      { n: "Inès Moreau", e: "4 de janeiro de 2027", c: "Vaud" },
    ],
    fiches: "Recibos de vencimento · Léa Fontaine",
    mois: ["Janeiro de 2027", "Dezembro de 2026"],
    congesT: "Dias de ausência restantes", conges: "Férias", congesV: "Restam 18 dias",
  },
  tva: {
    alt: "Cronologia fictícia da declaração de IVA do 4.º trimestre de 2026: documentos recebidos, declaração preparada, validada pelo cliente e entregue online antes do prazo legal.",
    legende: "Prazo legal: {{fact:tva.delai_decompte}} após o fim do período ({{fact:tva.delai_decompte|ref}}).",
    titre: "Declaração de IVA · 4.º trimestre de 2026",
    enCours: "Em curso", depose: "Entregue", delai: "Prazo",
    etapes: [
      { n: "Documentos recebidos", d: "26 de janeiro de 2027" },
      { n: "Declaração preparada", d: "IVA a pagar {m}" },
      { n: "Validada por si", d: "9 de fevereiro de 2027" },
      { n: "Entregue online", d: "10 de fevereiro de 2027" },
    ],
  },
  odoo: {
    alt: "Esquema fictício de uma reconciliação bancária: quatro linhas de um extrato CAMT.053 de janeiro de 2027, cada uma reconciliada com uma fatura ou um lançamento.",
    legende: "Um esquema, não uma captura de ecrã.",
    titre: "Reconciliação bancária",
    sous: "Extrato CAMT.053 · janeiro de 2027",
    lignes: [
      { d: "8 jan.", n: "Transferência Boulangerie Favre", m: 1250, doc: "Fatura 2027-003" },
      { d: "12 jan.", n: "Fatura QR Garage des Acacias", m: -386.4, doc: "Fatura de fornecedor" },
      { d: "15 jan.", n: "Renda da oficina", m: -2400, doc: "Encargos com instalações" },
      { d: "31 jan.", n: "Comissão de manutenção", m: -12, doc: "Encargos bancários" },
    ],
    aRapprocher: "Por reconciliar", rapproche: "Reconciliada",
    total: "4 de 4 reconciliadas",
  },
};

export const MAQUETTES: Record<Locale, TextesMaquettes> = { fr, en, de, es, pt };
