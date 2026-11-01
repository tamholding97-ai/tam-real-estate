"use client";

import { ABOUT, CONTACT, GENERAL, LINKS } from "../section-defs";
import { SectionForm } from "./section-form";

const DEFS = { GENERAL, ABOUT, CONTACT, LINKS };

/** A settings-style website section page, by the name of its definition (../section-defs) */
export function SectionPage({ name }) {
  return <SectionForm def={DEFS[name]} />;
}
