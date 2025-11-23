import { prisma } from "@/utils/prisma";
import { NextResponse } from "next/server";
import { comparePassword } from "@/utils/auth";
import { generateTokens, parseExpiryTime } from "@/utils/tokens";


export async function POST(req) {
    try {
        const { email, password } = await req.json();

        if (!email || !password) {
            return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
        }

        const passwordMatch = comparePassword(password, user.passHash);
        if (!passwordMatch) {
            return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
        }

        const expiryTime = process.env.JWT_REFRESH_EXPIRY_TIME || "1d";
        const expiryMs = parseExpiryTime(expiryTime);
        const expiryDate = new Date(Date.now() + expiryMs);

        const session = await prisma.session.create({
            data: {
                userId: user.id,
                expires: expiryDate,
            },
        });

        const tokens = generateTokens({ sId: session.id, userId: user.id });

        return NextResponse.json({ userId: user.id, ...tokens }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: `Invalid request: ${error}` }, { status: 400 });
    }
}
