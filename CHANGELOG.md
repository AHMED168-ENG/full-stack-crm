# Changelog

Notable changes to this project, newest first. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-06

First tagged release, covering the code as it stands:

- **Backend** (`backend/`): NestJS API on Prisma and PostgreSQL. Multi-tenant data model with JWT auth carrying tenant and role claims, role-based access control, BullMQ queues over Redis, and Docker support.
- **Frontend** (`frontend/`): Next.js 15 app router front end with Tailwind CSS.
- **Tooling**: MIT license, CI workflow (install, Prisma generate, build) and Dependabot for both packages.
