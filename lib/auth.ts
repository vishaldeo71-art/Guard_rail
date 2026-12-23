import { NextRequest } from "next/server";
export function requestOrigin(req: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  return configured ? new URL(configured).host : (req.headers.get("host") || "localhost:3000");
}
