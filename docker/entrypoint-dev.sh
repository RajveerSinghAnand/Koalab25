#!/bin/bash

set -e

echo "Waiting for database..."
until pg_isready -h db -p 5432; do
  sleep 1
done

echo "Running dev migrations..."
npx prisma migrate dev

echo "Starting dev server..."
# Next.js will handle its own build cache
# The .next directory is excluded from host mount via docker-compose volumes
npm run dev
