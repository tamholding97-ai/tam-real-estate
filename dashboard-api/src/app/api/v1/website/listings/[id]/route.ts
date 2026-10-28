import { deleteListingRoute, getListingRoute, updateListingRoute } from "@/modules/properties/properties.controller";

export const GET = getListingRoute;
export const PATCH = updateListingRoute;
export const DELETE = deleteListingRoute;
export const dynamic = "force-dynamic";
