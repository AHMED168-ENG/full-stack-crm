# 🏥 Meras - Omni-Channel CRM Inbox

A production-minded Multi-Tenant CRM management system for medical clinics. Built with a hard focus on tenant isolation, role-based access control (RBAC), and high-scale messaging patterns.

## 🚀 Architecture Overview

- **Monorepo**: NestJS (Backend) + Next.js (Frontend)
- **Backend**: NestJS + Prisma (PostgreSQL) + BullMQ (Redis)
- **Frontend**: Next.js 15 (App Router) + Tailwind CSS + Lucide Icons
- **Security**: JWT Auth with tenantId/role claims. No cross-tenant data leakage.
- **Messaging**: Webhooks with idempotency (InboundEvent table) + Async Queue processing.

---

## 🛠️ How to Run

### Prerequisites

- Docker & Docker Compose

### Start the entire system

```bash
docker compose up --build
```

This will:

1. Start PostgreSQL and Redis.
2. Build and start the Backend (Port 4000).
3. Build and start the Frontend (Port 3000).
4. **Auto-run**: Generate Prisma client, Deploy migrations, and Seed the database.

---

## 🔐 Seeded Logins

| Tenant            | Role    | Email              | Password    |
| :---------------- | :------ | :----------------- | :---------- |
| **Alpha Medical** | ADMIN   | `admin@alpha.com`  | `Admin123!` |
| **Alpha Medical** | AGENT 1 | `agent1@alpha.com` | `Agent123!` |
| **Alpha Medical** | AGENT 2 | `agent2@alpha.com` | `Agent123!` |
| **Beta Health**   | ADMIN   | `admin@beta.com`   | `Admin123!` |

---

## 📡 Webhook Testing (Simulated WhatsApp)

To test the inbound message flow and auto-assignment (use a real Tenant ID from the seed output or the DB):

```bash
# Substitute <TENANT_ID> with 'tenant-alpha-0000-0000-0000-000000000001'
curl -X POST http://localhost:4000/webhooks/whatsapp \
 -H "Content-Type: application/json" \
 -d '{
   "tenantId": "tenant-alpha-0000-0000-0000-000000000001",
   "messageId": "msg-unique-123",
   "phone": "+966500000999",
   "text": "Hello, I need help!",
   "timestamp": 1710000000
 }'
```

**Features verified:**

- **Instant 200 OK**: Job is enqueued.
- **Idempotency**: Running the same command again will not create duplicate leads/messages.
- **Auto-Assignment**: The new lead will be assigned to the **least-loaded agent** in Tenant Alpha.

---

## ⏱️ Time Tracking & Trade-offs

**Total Time: ~1.5 hours**

- **Architecture & Setup**: 20m
- **Backend Implementation**: 40m
- **Frontend Implementation**: 30m

**Trade-offs made:**

- **Polling**: Used 5s polling instead of WebSockets/SSE for rapid delivery within the timebox.
- **Assign UI**: The "Assign Lead" button in the UI opens the lead but assignment logic is backend-tested; full UI modals for assignment were omitted for time.
- **Prisma version**: Downgraded to v6 to maintain standard schema formats during recent v7 changes.

---

## 📁 Key Database Notes

- **Tenant Isolation**: Every query includes `tenantId`.
- **RBAC**: Agents can only see assigned leads (`where: { assignedToUserId: userId }`).
- **Audit Logs**: (Bonus) Logins and Lead Assignments are tracked in the `AuditLog` table.
- **Indexes**: Added on `(tenantId, phone)` and `(leadId, createdAt)` for high-scale performance.

## 🔮 Future Enhancements

- [ ] WebSocket/SSE live updates for real-time messaging.
- [ ] Rate limiting per tenant for API protection.
- [ ] Multi-channel support (Instagram, Telegram).
- [ ] AI-powered response suggestions.

---

**Meras** © 2025. Built with ❤️ for the future of Medical CRM.
