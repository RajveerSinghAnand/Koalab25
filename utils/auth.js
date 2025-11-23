import { prisma } from '@/utils/prisma';
import bcrypt from "bcrypt";
import {NextResponse} from "next/server";
import {verifyTokenFromRequest} from "@/utils/tokens";

export function enforceAuth(handler) {
    return async (request) => {
        const decoded = verifyTokenFromRequest(request);

        if (!decoded || !decoded.userId || !decoded.type || decoded.type !== "access" || !decoded.refreshToken) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Try to refresh if needed (handled by AuthContext instead)
        /*let token = null;
        if (decoded.refreshNeeded && decoded.refreshToken) {
            const decodedRefresh = verifyToken(decoded.refreshToken, "refresh");
            if (!decodedRefresh || !decodedRefresh.type || decodedRefresh.type !== "refresh") {
                return NextResponse.json({ error: "Invalid token" }, { status: 401 });
            }

            const session = await prisma.session.findUnique({ where: { id: decodedRefresh.sId } })
            if (!session) return NextResponse.json({ error: "Invalid token" }, { status: 401 });
            if (session.expires < Date.now()) {
                await deleteExpiredSession(session.id)
                return NextResponse.json({ error: "Token expired" }, { status: 401 })
            }

            token = generateJWT({ userId: decoded.userId }, decoded.refreshToken);
        }*/

        const params = request.url.split("/").pop();
        // Pass new token to client if needed
        // if (token)
        //     response.json.accessToken = token;
        return handler(request, decoded.userId, {params});
    };
}

export function hashPassword(password) {
    return bcrypt.hashSync(password, parseInt(process.env.BCRYPT_ROUNDS));
}

export function comparePassword(password, hash) {
    return bcrypt.compareSync(password, hash);
}

/**
 * Get the current authenticated user from the request
 * Returns null if not authenticated (allows for optional auth in development)
 * 
 * @param {Request} request - The Next.js request object (optional, will try to get from context)
 */
export async function getCurrentUser(request) {
    try {
        // Require request
        if (!request) {
            return null;
        }

        // Verify token from request
        const decoded = verifyTokenFromRequest(request);

        if (!decoded || !decoded.userId || !decoded.type || decoded.type !== "access") {
            return null;
        }

        // Fetch user from database
        if (!prisma || !prisma.user) {
            throw new Error('Prisma client not available');
        }
        
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                name: true,
                profilePicId: true,
            },
        });
        
        return user;
    } catch (error) {
        console.warn('Error getting current user:', error);
        return null;
    }
}
