import { prisma } from "@/utils/prisma";
import { hashPassword } from "@/utils/auth";
import { NextResponse } from "next/server";

export async function POST(req) {
    try {
        const { firstName, lastName, name, email, password } = await req.json();

        // Support both firstName/lastName and name for backward compatibility
        const fullName = name || (firstName && lastName ? `${firstName} ${lastName}` : firstName || lastName);

        if (!fullName || !email || !password) {
            return NextResponse.json({ error: "Name, email, and password are all required" },
                { status: 400 });
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return NextResponse.json({ error: "Email already exists" }, { status: 400 });
        }

        const passHash = hashPassword(password);
        const user = await prisma.user.create({
            data: { name: fullName, email, passHash },
        });

        return NextResponse.json(user, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: `Invalid request: ${error}` }, { status: 400 });
    }
}
