# SmartStock Pro - Inventory Management System

A complete, production-ready inventory management web application built with React, Node.js, Express, and SQLite.

## Features

### Authentication & Authorization
- JWT-based authentication
- Role-based access control (OWNER, ADMIN, STAFF, VIEW_ONLY)
- User registration with approval workflow
- Secure password hashing

### Core Features
- **Items Management**: Add, edit, delete items with categories, pricing, and vendor information
- **Stock Tracking**: Record Stock IN/OUT movements with automatic stock level updates
- **Real-time Stock Levels**: View current stock per warehouse with low-stock alerts
- **Vendors Management**: Manage vendor information
- **Warehouses**: Multiple warehouse support with stock transfers
- **Daily Reports**: Auto-generated reports with export to CSV/PDF
- **Backup System**: Manual and automatic database backups
- **Audit Log**: Complete audit trail of all state-changing operations
- **File Attachments**: Upload documents (PDF/JPG/PNG) for stock movements

### User Interface
- Modern, responsive design
- Animated splash screen
- Dashboard with KPIs and alerts
- Clean, professional UI with smooth transitions

## Tech Stack

**Frontend:**
- React 18
- Vite
- React Router
- Axios
- Lucide React (icons)

**Backend:**
- Node.js
- Express
- Prisma ORM
- SQLite database
- JWT authentication
- Multer (file uploads)
- node-cron (scheduled tasks)
- PDFKit & CSV-Writer (exports)

## Installation

### Prerequisites
- Node.js 18+ installed
- npm or yarn

### Setup Instructions

1. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Initialize Database**
   ```bash
   cd backend
   npx prisma migrate dev --name init
   npx prisma db seed
   ```

   This will create the SQLite database and seed it with a default OWNER account.

3. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   ```

## Running the Application

### Start Backend Server
```bash
cd backend
npm run dev
```
Backend will run on: http://localhost:5000

### Start Frontend Server
```bash
cd frontend
npm run dev
```
Frontend will run on: http://localhost:5173

## Default Credentials

**OWNER Account (Auto-created):**
- Email: `owner@smartstock.local`
- Password: `ChangeMe123!`

⚠️ **Important:** Change this password immediately after first login!

## User Roles & Permissions

| Role | Permissions |
|------|------------|
| **OWNER** | Full system access, can approve users, manage all data, download backups |
| **ADMIN** | Full access except cannot modify OWNER accounts |
| **STAFF** | Can add/edit items and stock movements, cannot delete users or download backups |
| **VIEW_ONLY** | Read-only access to dashboard, items, stock levels, and reports |

## Key Workflows

### New User Registration
1. User registers at `/register`
2. Account created with `PENDING` status
3. OWNER logs in and navigates to User Management
4. OWNER approves user and assigns role
5. User can now log in

### Stock Movement
1. Navigate to Stock Movements
2. Select type (IN or OUT)
3. Choose item and warehouse
4. Enter quantity
5. Optional: Upload supporting documents
6. Stock levels update automatically
7. System prevents negative stock for OUT movements

### Daily Reports
- Reports auto-generate at midnight for the previous day
- Manual generation available in Reports section
- Export options: CSV or PDF
- Shows total IN/OUT quantities, values, and closing stock

### Backups
- **Automatic**: Daily at 2:00 AM (keeps last 30)
- **Manual**: OWNER/ADMIN can create on-demand
- **Download**: OWNER-only access
- Includes all tables except passwords (redacted)

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password

### Users (Owner/Admin)
- `GET /api/users` - List all users
- `GET /api/users/pending` - List pending users
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `PUT /api/users/:id/approve` - Approve pending user
- `DELETE /api/users/:id` - Delete user

### Items
- `GET /api/items` - List items (with search/filter/pagination)
- `GET /api/items/:id` - Get item details
- `POST /api/items` - Create item
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Delete item

### Stock Movements
- `GET /api/stock-movements` - List movements
- `POST /api/stock-movements` - Create movement
- `POST /api/stock-movements/:id/attachments` - Upload attachment

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard KPIs

For complete API documentation, see the backend route files in `backend/src/routes/`.

## Database Schema

- **users** - User accounts with roles and permissions
- **items** - Inventory items with pricing and reorder levels
- **vendors** - Vendor information
- **warehouses** - Storage locations
- **stock_movements** - IN/OUT transactions
- **stock_levels** - Current stock per item/warehouse
- **attachments** - File uploads linked to movements
- **daily_reports** - Auto-generated daily summaries
- **audit_logs** - Complete audit trail
- **backups** - Backup metadata

## Project Structure

```
stock-wise/
├── backend/              # Express API server
│   ├── prisma/           # Database schema and migrations
│   ├── src/
│   │   ├── routes/       # API endpoints
│   │   ├── middleware/   # Auth, audit, file upload
│   │   ├── services/     # Business logic
│   │   └── utils/        # Helpers and scheduler
│   ├── uploads/          # Uploaded files
│   └── backups/          # Database backups
├── frontend/             # React application
│   └── src/
│       ├── components/   # Reusable components
│       ├── pages/        # Page components
│       ├── contexts/     # React contexts
│       └── services/     # API client
└── README.md
```

## Development Notes

- Backend uses ES modules (`"type": "module"`)
- Frontend proxies API requests to backend via Vite
- SQLite database file: `backend/prisma/dev.db`
- Scheduled tasks run automatically when server starts
- All passwords are hashed with bcrypt
- JWT tokens expire after 24 hours

## Production Considerations

1. Change `JWT_SECRET` in `.env`
2. Use PostgreSQL or MySQL instead of SQLite
3. Set up HTTPS
4. Configure file upload limits
5. Set up proper backup storage (cloud)
6. Enable rate limiting
7. Add input sanitization
8. Configure CORS for specific origins

## License

MIT

## Support

For issues or questions, please create an issue in the repository.
