"use client";

import { createContext, useContext } from "react";
import { texts } from "@/lib/text";

// The dashboard's content (lib/content), handed to the pages' browser parts by the layout.

const ContentContext = createContext(null);

export function ContentProvider({ content, children }) {
  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>;
}

export const useContent = () => useContext(ContentContext);

/** The texts for a language with the dashboard's content (browser parts) */
export const useTexts = (locale) => texts(locale, useContext(ContentContext));
