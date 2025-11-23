import { NextResponse } from 'next/server';
import { prisma } from '@/utils/prisma';
import { enforceAuth, getCurrentUser } from '@/utils/auth';

// GET /api/mood - Get mood entries for a date range
async function get(req, userId) {
  try {
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const date = searchParams.get('date'); // Single date query

    let where = { userId };

    if (date) {
      // Get entry for a specific date
      const targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);

      where.date = {
        gte: targetDate,
        lt: nextDay,
      };
    } else if (startDate && endDate) {
      // Get entries for a date range
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      where.date = {
        gte: start,
        lte: end,
      };
    } else {
      // Default: get entries for the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      thirtyDaysAgo.setHours(0, 0, 0, 0);

      where.date = {
        gte: thirtyDaysAgo,
      };
    }

    const entries = await prisma.moodEntry.findMany({
      where,
      orderBy: {
        date: 'desc',
      },
      select: {
        id: true,
        date: true,
        mood: true,
        journal: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(entries, { status: 200 });
  } catch (error) {
    console.error('Error fetching mood entries:', error);
    return NextResponse.json(
      { error: `Failed to fetch mood entries: ${error.message}` },
      { status: 500 }
    );
  }
}

// POST /api/mood - Create or update a mood entry for a specific date
async function post(req, userId) {
  try {
    const { date, mood, journal } = await req.json();

    if (!date) {
      return NextResponse.json(
        { error: 'Date is required' },
        { status: 400 }
      );
    }

    // Normalize date to start of day (remove time component)
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    // Check if entry already exists for this date
    const existingEntry = await prisma.moodEntry.findUnique({
      where: {
        userId_date: {
          userId,
          date: targetDate,
        },
      },
    });

    let entry;
    if (existingEntry) {
      // Update existing entry
      entry = await prisma.moodEntry.update({
        where: { id: existingEntry.id },
        data: {
          mood: mood !== undefined ? mood : existingEntry.mood,
          journal: journal !== undefined ? journal : existingEntry.journal,
        },
        select: {
          id: true,
          date: true,
          mood: true,
          journal: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } else {
      // Create new entry
      entry = await prisma.moodEntry.create({
        data: {
          userId,
          date: targetDate,
          mood: mood || null,
          journal: journal || null,
        },
        select: {
          id: true,
          date: true,
          mood: true,
          journal: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }

    return NextResponse.json(entry, { status: 200 });
  } catch (error) {
    console.error('Error saving mood entry:', error);
    return NextResponse.json(
      { error: `Failed to save mood entry: ${error.message}` },
      { status: 500 }
    );
  }
}

export const GET = enforceAuth(get);
export const POST = enforceAuth(post);

