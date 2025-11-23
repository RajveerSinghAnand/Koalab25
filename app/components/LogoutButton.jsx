'use client';

import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export default function LogoutButton({ className = "", children = "Logout" }) {
    const router = useRouter();
    const { logout } = useAuth();

    const handleLogout = async () => {
        await logout();
        router.push('/login');
    };

    return (
        <button
            onClick={ handleLogout }
            // Change styling as needed
            className={`px-4 py-2 bg-[#736EAE] text-white rounded hover:bg-[#D0ADC4] transition ${className}`}
        >
            {children}
        </button>
    );
}
