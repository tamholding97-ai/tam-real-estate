import { createUnitRoute, listUnitsRoute } from "@/modules/properties/properties.controller";

export const GET = listUnitsRoute;
export const POST = createUnitRoute;
export const dynamic = "force-dynamic";
