import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb, ToolIndex } from "@/components/site/blocks";
import { toolName } from "@/components/site/labels";
import { JsonLd } from "@/components/json-ld";
import { collectionLd } from "@/lib/jsonld-pages";
import { hasLocale, hrefFor, OUTIL_IDS } from "@/lib/routes";
import { Shell } from "@/components/site/shell";
import { getItem } from "@/lib/content";
import { getT } from "@/lib/i18n";
import { pageMetadata } from "@/lib/page-meta";
import { isLocale } from "@/lib/site";
import { typo } from "@/lib/typo";

/* Index des calculateurs : /<langue>/outils/ (content/<langue>/outils.md). Les calculateurs eux-mêmes :
   app/[locale]/outils/[slug]/page.tsx. */
type Props = { params: Promise<{ locale: string }> };

async function itemFor(params: Props["params"]) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return getItem(locale, "outils");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata(await itemFor(params));
}

export default async function OutilsHub({ params }: Props) {
  const item = await itemFor(params);
  const locale = item.locale;
  const t = getT(locale);
  return (
    <Shell locale={locale} route="outils">
    <main id="contenu">
      <JsonLd data={collectionLd(item, OUTIL_IDS.filter((id) => hasLocale(id, locale)).map((id) => ({ name: toolName(locale, id).name, path: hrefFor(id, locale) })))} />
      <Breadcrumb locale={locale} crumbs={[{ name: t("ui:home"), path: `/${locale}/` }, { name: typo(locale, item.h1) }]} path={item.path} />
      <section className="phead phead--short" data-dock-sentinel>
        <div className="wrap grid"><div className="c-1-8"><h1 className="d-1">{typo(locale, item.h1)}</h1><p className="lede">{typo(locale, item.description)}</p></div></div>
      </section>
      <section className="sec sec--sm">
        <div className="wrap">
          <ToolIndex locale={locale} />
          {item.html.trim() && <div className="prose" style={{ marginTop: 40 }} dangerouslySetInnerHTML={{ __html: typo(locale, item.html) }} />}
        </div>
      </section>
    </main>
    </Shell>
  );
}
