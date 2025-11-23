import { NextResponse } from "next/server";
import { prisma } from "@/utils/prisma";
import { enforceAuth, comparePassword, hashPassword, getCurrentUser } from "@/utils/auth";
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';


async function get(req, userId) {
    try {
        // Get query params for optional includes
        const { searchParams } = new URL(req.url);
        const includeGroups = searchParams.get("includeGroups") === "true";
        const includeCourses = searchParams.get("includeCourses") === "true";

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                name: true,
                profilePicId: true,
                profilePic: {
                    select: {
                        path: true,
                    },
                },
                createdAt: true,
                updatedAt: true,
                // Optional relations
                ...(includeGroups && {
                    groups: {
                        select: {
                            role: true,
                            group: {
                                select: {
                                    id: true,
                                    name: true,
                                    profilePic: {
                                        select: {
                                            path: true,
                                        },
                                    },
                                },
                            },
                        },
                    },
                }),
                ...(includeCourses && {
                    courses: {
                        select: {
                            course: {
                                select: {
                                    id: true,
                                    name: true,
                                    code: true,
                                },
                            },
                        },
                    },
                }),
            },
        });

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        return NextResponse.json(user, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: `Invalid request: ${error}` }, { status: 400 });
    }
}

async function put(req, userId) {
    // Update user details (not only do they need to be logged in,
    // but they also need to provide the correct curPassword to change their information)
    try {
        const { name, email, curPassword, newPassword = ""} = await req.json();

        if (!name || !email || !curPassword) {
            return NextResponse.json({ error: "Name, email, and curPassword are all required" },
                { status: 400 });
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser && existingUser.id !== userId) {
            return NextResponse.json({ error: "Email is already in use" }, { status: 400 });
        }

        const user = await prisma.user.findUnique({ where: { id: userId } });
        // Check if the user exists and the password is correct
        if (!user || !comparePassword(curPassword, user.passwordHash)) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }

        const updateData = {
            name,
            email,
        };

        if (newPassword !== "")
            updateData.passHash = hashPassword(newPassword);

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                updatedAt: true,
            },
        });

        return NextResponse.json({
            message: "Profile updated successfully",
            user: updatedUser,
        }, { status: 200 });
    } catch (error) {
        return NextResponse.json({ error: `Invalid request: ${error}` }, { status: 400 });
    }
}

async function patch(req, userId) {
    try {
        const formData = await req.formData();
        const name = formData.get('name');
        const profilePicFile = formData.get('profilePic');

        if (!name) {
            return NextResponse.json({ error: "Name is required" }, { status: 400 });
        }

        const updateData = { name };

        // Handle profile picture upload if provided
        if (profilePicFile && profilePicFile instanceof File) {
            // Create uploads directory if it doesn't exist
            const uploadsDir = join(process.cwd(), 'uploads', userId);
            if (!existsSync(uploadsDir)) {
                await mkdir(uploadsDir, { recursive: true });
            }

            // Generate unique filename
            const timestamp = Date.now();
            const originalName = profilePicFile.name;
            const fileName = `${timestamp}-${originalName}`;
            const filePath = join(uploadsDir, fileName);

            // Save file to filesystem
            const bytes = await profilePicFile.arrayBuffer();
            const buffer = Buffer.from(bytes);
            await writeFile(filePath, buffer);

            const relativePath = `uploads/${userId}/${fileName}`;

            // Delete old profile picture if exists
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { profilePicId: true },
            });

            if (user?.profilePicId) {
                try {
                    await prisma.file.delete({ where: { id: user.profilePicId } });
                } catch (err) {
                    console.warn('Error deleting old profile picture:', err);
                }
            }

            // Create new file record
            const profilePicFileRecord = await prisma.file.create({
                data: {
                    path: relativePath,
                    type: 'GENERIC',
                    metadata: {
                        originalName,
                        size: buffer.length,
                        mimeType: profilePicFile.type,
                    },
                    ownerId: userId,
                },
            });

            updateData.profilePicId = profilePicFileRecord.id;
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                profilePicId: true,
                updatedAt: true,
            },
        });

        return NextResponse.json({
            message: "Profile updated successfully",
            user: updatedUser,
        }, { status: 200 });
    } catch (error) {
        console.error('Error updating profile:', error);
        return NextResponse.json({ error: `Invalid request: ${error.message}` }, { status: 400 });
    }
}

export const GET = enforceAuth(get);
export const PUT = enforceAuth(put);
export const PATCH = enforceAuth(patch);
