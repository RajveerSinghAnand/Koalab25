import { prisma, deleteExpiredSession } from "@/utils/prisma";
import { NextResponse } from "next/server";
import { verifyToken, generateJWT } from "@/utils/tokens";

export async function POST(request) {
    const { refreshToken } = await request.json();

    const decoded = verifyToken(refreshToken, "refresh");
    if (!decoded || !decoded.type || decoded.type !== "refresh" || !decoded.userId || !decoded.sId) {
        return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const session = await prisma.session.findUnique({ where: { id: decoded.sId } })
    if (!session) return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    if (session.expires < Date.now()) {
        await deleteExpiredSession(session.id)
        return NextResponse.json({ error: "Token expired" }, { status: 401 })
    }

    const token = generateJWT({ userId: decoded.userId }, refreshToken);
    return NextResponse.json({ accessToken: token }, { status: 200 });
}
