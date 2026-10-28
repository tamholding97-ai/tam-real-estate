import { createListingRoute, listListingsRoute } from "@/modules/properties/properties.controller";

export const GET = listListingsRoute;
export const POST = createListingRoute;
export const dynamic = "force-dynamic";
