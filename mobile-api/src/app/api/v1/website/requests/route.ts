import { createRequestRoute, myRequestsRoute } from "@/modules/website/website.controller";

export const GET = myRequestsRoute;
export const POST = createRequestRoute;
export const dynamic = "force-dynamic";
