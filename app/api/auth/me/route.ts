import { NextRequest, NextResponse } from "next/server.js";

import { getCurrentUser } from "../../../../lib/auth/session.ts";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser(request);

  if (!user) {
    return NextResponse.json({ success: false, error: "Não autenticado" }, { status: 401 });
  }

  return NextResponse.json({ success: true, data: { user } });
}
