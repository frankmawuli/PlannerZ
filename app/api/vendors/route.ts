import { handle } from "@/lib/http";
import { optionalUserId } from "@/lib/auth";
import { listVendors, listVendorsSchema } from "@/modules/vendors/service";

export const GET = handle(async (request: Request) => {
  const input = listVendorsSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
  return Response.json(await listVendors(input, await optionalUserId()));
});
