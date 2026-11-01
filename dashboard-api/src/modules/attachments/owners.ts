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
  /** Its uploaded pictures are also added to the Saved Gallery (modules/media) */
  library?: boolean;
}

export const OWNERS: Record<string, OwnerRule> = {
  // An app user's profile photo, set or removed by an admin
  member: { table: "members", folder: "members", permission: "members.manage", purposes: { photo: { single: true } } },
  // A website listing's photos (their order and which are shown are kept on the listing)
  listing: { table: "listings", folder: "listings", permission: "website.content", purposes: { gallery: { max: 60 } }, library: true },
  // Pictures in a website section (logos, the share picture, the About photo) and in a list section's
  // item (a company's or partner's logo, a gallery photo); their addresses are kept in the section's data
  site: { table: "site_sections", folder: "site", permission: "website.content", purposes: { picture: { max: 200 } }, library: true },
  site_item: { table: "site_items", folder: "site", permission: "website.content", purposes: { picture: { max: 10 } }, library: true },
  // A blog article's cover (its address is kept on the article)
  article: { table: "articles", folder: "articles", permission: "website.content", purposes: { cover: { single: true } }, library: true },
  // A Company Profile document's cover picture (its address is kept on the document)
  document: { table: "website_documents", folder: "documents", permission: "website.content", purposes: { cover: { single: true } }, library: true },
  // A Saved Gallery photo uploaded on its own page (and its replacements)
  media: { table: "media", folder: "library", permission: "website.content", purposes: { file: { single: true } } },
};
