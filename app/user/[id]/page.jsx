'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { getUserFromToken } from "@/utils/api";

export default function ProtectedPage() {
    const { loggedIn, loading, accessToken } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !loggedIn) {
            router.push('/login');
        }
    }, [loggedIn, loading, router]);

    if (loading) {
        return <div>Loading...</div>;
    }

    if (!loggedIn) {
        return null;
    }

    // Fetch user data using the accessToken
    const user = getUserFromToken(accessToken).then();


    return (
        <div>
            <h1>Welcome, {user?.name}!</h1>
            {/* Your protected content */}
        </div>
    );
}
