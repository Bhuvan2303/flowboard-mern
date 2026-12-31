# Demo data

Run `npm run seed` after configuring `MONGODB_URI` to create five sample work items. The seed script upserts only those sample titles and does not clear the database or modify existing rows with matching titles. Sample due dates are calculated relative to the day the seed command runs so the board demonstrates upcoming and overdue work.
