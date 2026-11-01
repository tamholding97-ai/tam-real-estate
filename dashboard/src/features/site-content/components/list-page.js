"use client";

import { COMPANIES, FIELDS, GALLERY, PARTNERS } from "../list-defs";
import { ListSection } from "./list-section";

const DEFS = { COMPANIES, FIELDS, PARTNERS, GALLERY };

/** A list-style website section page, by the name of its definition (../list-defs) */
export function ListPage({ name }) {
  return <ListSection def={DEFS[name]} />;
}
