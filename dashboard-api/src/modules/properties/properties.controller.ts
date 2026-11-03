import { audit, diff } from "@/lib/audit";
import { created, ok } from "@/lib/response";
import { refreshWebsite } from "@/lib/website";
import { parseBody, parseQuery, route } from "@/middleware/route";
import { addListing, duplicateListing, editListing, getListing, getListings, removeListing, reorderListings } from "./listings.service";
import { addUnit, editProject, editUnit, getProjects, listUnits, removeUnit } from "./properties.service";
import {
  createListingBody,
  reorderListingsBody,
  unitBody,
  unitsQuery,
  updateListingBody,
  updateProjectBody,
  updateUnitBody,
} from "./properties.validation";

const view = { permission: "properties.view" };
const manage = { permission: ["properties.view", "properties.manage"] };
const content = { permission: "website.content" };

const PROJECT_FIELDS = ["nameEn", "nameAr", "locationEn", "locationAr", "kind", "mix"];
const UNIT_FIELDS = ["code", "type", "bedrooms", "sizeSqm", "rentMonthly", "salePrice", "status", "notes"];

// ---------------------------------------------------------------- projects and units

// GET /api/v1/properties/projects -> { items }   with occupancy and units per status
export const listProjectsRoute = route(async ({ locale }) => ok(await getProjects(locale)), view);

// PATCH /api/v1/properties/projects/:id  { nameEn?, nameAr?, locationEn?, locationAr?, kind?, mix? }
export const updateProjectRoute = route<{ id: string }>(async ({ req, params, user, locale }) => {
  const body = await parseBody(req, updateProjectBody);
  const { before, after } = await editProject(params.id, body, user.id, locale);
  await audit(req, user.id, { action: "project.update", entityType: "project", entityId: params.id, summary: after.nameEn, changes: diff(before, after, PROJECT_FIELDS) });
  return ok(after);
}, manage);

// GET /api/v1/properties/units?projectId&status&type&search&sortBy&sortDir&page&pageSize
export const listUnitsRoute = route(async ({ req, locale }) => ok(await listUnits(parseQuery(req, unitsQuery), locale)), view);

// POST /api/v1/properties/units  { projectId, code, type, bedrooms?, sizeSqm?, rentMonthly?, salePrice?, status?, notes? }
export const createUnitRoute = route(async ({ req, user, locale }) => {
  const unit = await addUnit(await parseBody(req, unitBody), user.id, locale);
  await audit(req, user.id, { action: "unit.create", entityType: "unit", entityId: unit.id, summary: unit.code });
  return created(unit);
}, manage);

// PATCH /api/v1/properties/units/:id  (any of the fields above)
export const updateUnitRoute = route<{ id: string }>(async ({ req, params, user, locale }) => {
  const body = await parseBody(req, updateUnitBody);
  const { before, after } = await editUnit(params.id, body, user.id, locale);
  const changes = diff(before, after, UNIT_FIELDS) ?? {};
  if (before.project.id !== after.project.id) changes.project = [before.project.code, after.project.code];
  await audit(req, user.id, { action: "unit.update", entityType: "unit", entityId: params.id, summary: after.code, changes: Object.keys(changes).length ? changes : null });
  return ok(after);
}, manage);

// DELETE /api/v1/properties/units/:id -> deleted (kept in the database)
export const deleteUnitRoute = route<{ id: string }>(async ({ req, params, user }) => {
  const result = await removeUnit(params.id, user.id);
  await audit(req, user.id, { action: "unit.delete", entityType: "unit", entityId: params.id, summary: result.code });
  return ok(result);
}, manage);

// ---------------------------------------------------------------- website listings

const LISTING_FIELDS = [
  "isVisible", "isExclusive", "projectId", "nameEn", "nameAr", "subEn", "subAr", "areaEn", "areaAr", "descriptionEn", "descriptionAr",
  "location", "types", "purposes", "amenities", "rentFrom", "buyFrom", "priceNoteEn", "priceNoteAr", "bedsMin", "bedsMax", "unitsCount",
  "unitLabelEn", "unitLabelAr", "sizeEn", "sizeAr", "features",
];

// GET /api/v1/website/listings -> { items, projects }   in "Recommended" order
export const listListingsRoute = route(async ({ locale }) => ok(await getListings(locale)), content);

// GET /api/v1/website/listings/:id -> the listing + projects
export const getListingRoute = route<{ id: string }>(async ({ params, locale }) => ok(await getListing(params.id, locale)), content);

// POST /api/v1/website/listings  { slug, nameEn, nameAr } -> a hidden listing to fill in
export const createListingRoute = route(async ({ req, user, locale }) => {
  const listing = await addListing(await parseBody(req, createListingBody), user.id, locale);
  await audit(req, user.id, { action: "listing.create", entityType: "listing", entityId: listing.id, summary: listing.nameEn });
  return created(listing);
}, content);

// PATCH /api/v1/website/listings/:id  (any field of the property page) -> live on the website
export const updateListingRoute = route<{ id: string }>(async ({ req, params, user, locale }) => {
  const body = await parseBody(req, updateListingBody);
  const { before, after } = await editListing(params.id, body, user.id, locale);
  const changes = diff(before, after, LISTING_FIELDS) ?? {};
  // Photos as how many there are (their addresses say little)
  const srcs = (photos: { src: string }[]) => photos.map((p) => p.src).join(" ");
  if (srcs(before.photos) !== srcs(after.photos)) changes.photos = [before.photos.length, after.photos.length];
  await audit(req, user.id, { action: "listing.update", entityType: "listing", entityId: params.id, summary: after.nameEn, changes: Object.keys(changes).length ? changes : null });
  await refreshWebsite(["listings"]);
  return ok(after);
}, content);

// POST /api/v1/website/listings/:id/duplicate -> a hidden copy to edit ("Copy of …")
export const duplicateListingRoute = route<{ id: string }>(async ({ req, params, user, locale }) => {
  const listing = await duplicateListing(params.id, user.id, locale);
  await audit(req, user.id, { action: "listing.duplicate", entityType: "listing", entityId: listing.id, summary: listing.nameEn });
  return created(listing);
}, content);

// DELETE /api/v1/website/listings/:id -> gone from the website; its requests stay
export const deleteListingRoute = route<{ id: string }>(async ({ req, params, user }) => {
  const result = await removeListing(params.id);
  await audit(req, user.id, { action: "listing.delete", entityType: "listing", entityId: params.id, summary: result.name });
  await refreshWebsite(["listings"]);
  return ok(result);
}, content);

// PUT /api/v1/website/listings/order  { ids: [...] } -> the list in its new order
export const orderListingsRoute = route(async ({ req, user, locale }) => {
  const result = await reorderListings((await parseBody(req, reorderListingsBody)).ids, locale, user.id);
  await audit(req, user.id, { action: "listing.reorder", entityType: "listing" });
  await refreshWebsite(["listings"]);
  return ok(result);
}, content);
