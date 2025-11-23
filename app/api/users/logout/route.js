import { NextResponse } from "next/server";
import { prisma } from "@/utils/prisma";
import { verifyToken, verifyTokenFromRequest } from "@/utils/tokens";

export async function POST(request) {
    try {
        const decoded = verifyTokenFromRequest(request);

        if (!decoded || !decoded.type || decoded.type !== "access" || !decoded.refreshToken) {
            return NextResponse.json({ error: "Invalid request" }, { status: 400 });
        }

        // Get refresh token to get sId
        if (decoded.refreshToken) {
            const decodedRefresh = verifyToken(decoded.refreshToken, "refresh");
            if (!decodedRefresh || !decodedRefresh.type || decodedRefresh.type !== "refresh") {
                return NextResponse.json({ error: "Invalid request" }, { status: 400 });
            }

            await prisma.session.delete({ where: { id: decodedRefresh.sId }})
        }

        return NextResponse.json({ message: "Session terminated successfully" }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: `Invalid request: ${error}` }, { status: 400 });
    }
}
