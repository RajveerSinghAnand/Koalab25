import jwt from "jsonwebtoken";

export function generateTokens(object) {
    const refresh = generateRefreshToken(object);

    return {
        refreshToken: refresh,
        accessToken: generateJWT({ userId: object.userId }, refresh),
    };
}

export function generateJWT(object, refreshToken) {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not defined");
    }
    return jwt.sign({ ...object, type: "access", refreshToken }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRY_TIME
    });
}

export function verifyToken(token, type = "access") {
    let decoded;
    const secret = type === "access" ? process.env.JWT_SECRET : process.env.JWT_REFRESH_SECRET;
    try {
        decoded = jwt.decode(token);
        if (!secret) {
            throw new Error("JWT secret is not defined");
        }
        jwt.verify(token, secret);
        if (!decoded)
            return null;
        return decoded;
    } catch (err) {
        if (err.name === "TokenExpiredError" && decoded.type === "access") {
            return { refreshNeeded: true, ...decoded };
        }
        return null;
    }
}

function generateRefreshToken(object) {
    if (!process.env.JWT_REFRESH_SECRET) {
        throw new Error("JWT_REFRESH_SECRET is not defined");
    }

    return jwt.sign({ ...object, type: "refresh" }, process.env.JWT_REFRESH_SECRET, {
        expiresIn: process.env.JWT_REFRESH_EXPIRY_TIME,
    });
}

export function verifyTokenFromRequest(request) {
    if (!request || !request.headers) return null;
    
    const authorization = request.headers.get("authorization");

    if (!authorization) return null;

    const token = authorization.replace("Bearer ", "");

    return verifyToken(token, "access");
}

export function parseExpiryTime(timeString) {
    const regex = /^(\d+)([smhdw])$/;
    const match = timeString.match(regex);

    if (!match) {
        throw new Error(`Invalid expiry time format: ${timeString}`);
    }

    const value = parseInt(match[1]);
    const unit = match[2];

    const multipliers = {
        's': 1000,           // seconds
        'm': 60 * 1000,      // minutes
        'h': 60 * 60 * 1000, // hours
        'd': 24 * 60 * 60 * 1000, // days
        'w': 7 * 24 * 60 * 60 * 1000, // weeks
    };

    return value * multipliers[unit];
}

export function setTokens(accessToken, refreshToken) {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
}

export function getAccessToken() {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('accessToken');
}

export function getRefreshToken() {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('refreshToken');
}

export function clearTokens() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
}
