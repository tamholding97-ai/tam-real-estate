// What can have pictures (or files), and which kinds. A project adds a line per owner, e.g.
//   product: { table: "products", folder: "products", permission: "products.manage",
//              purposes: { cover: { single: true }, gallery: { max: 10 }, brochure: { single: true, pdf: true } } },
// single: a new file replaces the current one · max: how many at once · pdf: a PDF is accepted besides pictures.
// Files go to storage under `folder`; one row per file in `attachments` (owner_type = the key here).

export interface PurposeRule {
  single?: boolean;
  max?: number;
  pdf?: boolean;
}
export interface OwnerRule {
  /** The table the owner's id is in (checked before upload) */
  table: string;
  folder: string;
  /** Needed to upload or remove its files */
  permission: string;
  purposes: Record<string, PurposeRule>;
}

export const OWNERS: Record<string, OwnerRule> = {
  // An app user's profile photo, set or removed by an admin
  member: { table: "members", folder: "members", permission: "members.manage", purposes: { photo: { single: true } } },
  // A website listing's photos (their order and which are shown are kept on the listing)
  listing: { table: "listings", folder: "listings", permission: "website.content", purposes: { gallery: { max: 60 } } },
  // A Company Profile document's cover picture (its address is kept on the document)
  // Pictures in a website section (logos, the share picture, the About photo) and in a list section's
  // item (a company's or partner's logo, a gallery photo); their addresses are kept in the section's data
  site: { table: "site_sections", folder: "site", permission: "website.content", purposes: { picture: { max: 200 } } },
  site_item: { table: "site_items", folder: "site", permission: "website.content", purposes: { picture: { max: 10 } } },
  // A blog article's cover (its address is kept on the article)
  article: { table: "articles", folder: "articles", permission: "website.content", purposes: { cover: { single: true } } },
  document: { table: "website_documents", folder: "documents", permission: "website.content", purposes: { cover: { single: true } } },
};
