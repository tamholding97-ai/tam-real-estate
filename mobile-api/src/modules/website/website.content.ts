import { queryRows } from "@/lib/db";

// Everything tam.com.qa shows besides the properties, as edited in the dashboard: the website sections
// (General Settings, About, Contact & Working Hours, Link Control, the headings), the list sections'
// shown items in order, the shown blog articles, the drop-down lists and the Company Profile documents.
// Pictures are website paths (/img/…) or uploaded pictures' full addresses, as saved.

type Bi = { en: string; ar: string };

export async function websiteContent() {
  const [sections, items, articles, lists, documents] = await Promise.all([
    queryRows<{ key: string; data: Record<string, unknown> }>(`SELECT key, data FROM site_sections`),
    queryRows<{ id: string; section: string; data: Record<string, unknown> }>(
      `SELECT id, section, data FROM site_items WHERE is_visible ORDER BY section, sort_order, created_at`,
    ),
    queryRows<{
      slug: string;
      category: string;
      title_en: string;
      title_ar: string;
      excerpt_en: string;
      excerpt_ar: string;
      body_en: string;
      body_ar: string;
      read_minutes: number;
      cover: string;
      is_featured: boolean;
      published_at: Date;
    }>(
      `SELECT slug, category, title_en, title_ar, excerpt_en, excerpt_ar, body_en, body_ar, read_minutes, cover, is_featured, published_at
       FROM articles WHERE is_visible ORDER BY is_featured DESC, published_at DESC`,
    ),
    queryRows<{ list: string; code: string; label_en: string; label_ar: string; is_active: boolean }>(
      `SELECT list, code, label_en, label_ar, is_active FROM list_items ORDER BY list, sort_order, code`,
    ),
    queryRows<{
      key: string;
      title_en: string;
      title_ar: string;
      short_en: string;
      short_ar: string;
      description_en: string;
      description_ar: string;
      file_type: string;
      file_size: string;
      pages: number;
      cover: string;
    }>(
      `SELECT key, title_en, title_ar, short_en, short_ar, description_en, description_ar, file_type, file_size, pages, cover
       FROM website_documents WHERE is_active AND deleted_at IS NULL ORDER BY sort_order, created_at`,
    ),
  ]);
  const bi = (en: string, ar: string): Bi => ({ en, ar });

  const sectionData = Object.fromEntries(sections.map((s) => [s.key, s.data]));
  // The notification email is for the team, not visitors
  if (sectionData.general) delete (sectionData.general as Record<string, unknown>).notifyEmail;

  const itemsBySection: Record<string, Record<string, unknown>[]> = { companies: [], fields: [], partners: [], gallery: [] };
  for (const i of items) (itemsBySection[i.section] ??= []).push({ id: i.id, ...i.data });

  const listsByKey: Record<string, { code: string; label: Bi; on: boolean }[]> = {};
  for (const l of lists) (listsByKey[l.list] ??= []).push({ code: l.code, label: bi(l.label_en, l.label_ar), on: l.is_active });

  return {
    sections: sectionData,
    items: itemsBySection,
    articles: articles.map((a) => ({
      slug: a.slug,
      category: a.category,
      title: bi(a.title_en, a.title_ar),
      excerpt: bi(a.excerpt_en, a.excerpt_ar),
      body: bi(a.body_en, a.body_ar),
      readMinutes: a.read_minutes,
      cover: a.cover,
      featured: a.is_featured,
      publishedAt: a.published_at.toISOString(),
    })),
    lists: listsByKey,
    documents: documents.map((d) => ({
      key: d.key,
      title: bi(d.title_en, d.title_ar),
      short: bi(d.short_en, d.short_ar),
      description: bi(d.description_en, d.description_ar),
      type: d.file_type,
      size: Number(d.file_size) || 0,
      pages: d.pages,
      cover: d.cover,
    })),
  };
}
