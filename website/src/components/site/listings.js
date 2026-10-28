"use client";

import { createContext, useContext } from "react";

// The properties on the website (lib/listings), handed to the pages' browser parts by the layout.

const ListingsContext = createContext([]);

export function ListingsProvider({ listings, children }) {
  return <ListingsContext.Provider value={listings}>{children}</ListingsContext.Provider>;
}

export const useListings = () => useContext(ListingsContext);

/** A listing by its address (/property/<id>), or null */
export function useListing(id) {
  return useListings().find((l) => l.id === id) ?? null;
}
