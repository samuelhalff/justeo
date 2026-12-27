type Bloc = { h2: string; p: string; does: string[]; alt: string; legende: string };
export type TextesEspaceClient = {
  fictif: string;
  sommaire: string;
  accueil: { h2: string; p: string; lien: string; altPanneau: string; legende: string };
  ecran: {
    soldeOuvert: string; aJour: string; factures: string; facturesD: string;
    colFacture: string; colTotal: string; colOuvert: string; colDocument: string; payee: string;
    /* Factures fictives : numéro · libellé de la grille des tarifs, période (montants tirés de tarifs.json, index.tsx). */
    echeance: string; mois: string; moisEntree: string; annee: string; salaries: string;
    role: string; roleD: string;
    documents: string; documentsD: string; envoyerDoc: string; manque: string; fournir: string; envoi: string;
    fichierReleve: string; docNouveau: { d: string; t: string };
    r1: string; r1s: string; r2: string; r2s: string;
    colDoc: string; colEnvoye: string; colTaille: string; duClient: string; deFid: string;
    docs: { n: string; d: string; de: "client" | "fiduciaire"; t: string }[];
    impots: string; impotsD: string; colDecl: string; colEtat: string; colDelai: string; enCours: string;
    decl: { n: string; s: string; etat: string; ok: boolean; delai?: string; reste?: string }[];
    compta: string; comptaD: string; fournisseurs: string; envoyerFacture: string;
    ff: { n: string; s: string; m: string; etat: string; ok: boolean }[];
    releves: string; releve: string; releveS: string; envoyerReleve: string;
    pret: string; periode: string; periodeS: string; direPret: string;
  };
  page: {
    toc: [string, string, string, string, string];
    factures: Bloc; documents: Bloc; impots: Bloc; pieces: Bloc;
    employes: { h2: string; p: string[] };
    email: { h2: string; p: string[]; note: string };
    fin: string;
  };
};
