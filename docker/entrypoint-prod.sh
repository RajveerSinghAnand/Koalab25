#!/bin/bash

set -e

echo "Waiting for database..."
until pg_isready -h db -p 5432; do
  sleep 1
done

echo "Applying production migrations..."
npx prisma migrate deploy

echo "Starting app..."
npm run start
