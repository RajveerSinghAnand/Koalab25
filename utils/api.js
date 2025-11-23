const BASE_URL = process.env.BASE_URL || 'http://localhost:3000/api'; // Adjust as needed for your backend URL

export async function callBackendAPI(url, data, method = 'GET' || 'POST' || 'PUT' || 'DELETE', authToken,
    cache= 'default' || 'no-store' || 'force-cache' || 'only-if-cached' || 'no-cache' || 'reload') {
    const headers = {};

    if (authToken) {
        headers["Authorization"] = `Bearer ${authToken}`;
    }

    // Default Accept header
    headers["Accept"] = "application/json";

    let body;

    if (method !== "GET" && method !== "DELETE") {
        if (data instanceof FormData) {
            body = data;
        } else {
            headers["Content-Type"] = "application/json";
            body = JSON.stringify(data);
        }
    }

    if ((method === "GET" || method === "DELETE") && data) {
        url += "?" + new URLSearchParams(data).toString();
    }

    return await fetch(`${BASE_URL}${url}`, {
        cache: cache,
        method,
        headers,
        body
    });
}

export async function getUserFromToken(accessToken) {
    const data = {
        "includeGroups": "true",
        "includeCourses": "true",
    };

    const response = await callBackendAPI("/users", data, "GET", accessToken);

    if (!response.ok) {
        throw new Error(`Failed to search flights: ${response.status}`);
    }

    return await response.json();
}
