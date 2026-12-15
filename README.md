# 🏥 Smart Reference Tracker

A secure, real-time web application for hospital doctors to send, receive, and track inter-departmental patient references with integrated WhatsApp messaging and comprehensive department management.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-15.3.4-black.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-38B2AC.svg)

## 🌟 Features

- 🔐 **Secure Authentication** - Robust user authentication with Supabase Auth
- 📋 **Reference Management** - Create, view, and update patient references seamlessly
- 📱 **WhatsApp Integration** - Automatic WhatsApp message generation with department on-call numbers
- ⚡ **Real-time Updates** - Live updates using Supabase Realtime subscriptions
- 🔔 **Smart Notifications** - Instant alerts for new references with unread counts
- 🏥 **Department Management** - Comprehensive department on-call number management
- 📊 **Status Tracking** - Track reference status (SENT, ACKNOWLEDGED, SEEN, COMPLETE)
- 🔍 **Advanced Search** - Find references by patient name, ID, department, or status
- 🌐 **Offline Detection** - Graceful handling of network connectivity issues
- 🛡️ **Error Recovery** - Resilient error handling with automatic recovery
- 📱 **Responsive Design** - Fully optimized for desktop, tablet, and mobile devices
- 🌓 **Dark Mode Support** - System-aware theme with manual toggle options
- ♿ **Accessibility** - WCAG compliant design with proper ARIA labels
- 🔄 **Session Management** - Automatic token refresh with session expiry handling

## 🚀 Tech Stack

- **Frontend**: Next.js 15 with App Router, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Realtime, Row Level Security)
- **State Management**: TanStack Query (React Query) + Context API
- **UI Components**: Custom components with Tailwind CSS and Lucide icons
- **Validation**: Zod schema validation with React Hook Form
- **Error Handling**: ErrorBoundary with automatic recovery mechanisms
- **Network Detection**: Online/offline state management with user feedback
- **Real-time Communication**: Supabase Realtime subscriptions
- **Authentication**: Supabase Auth with JWT tokens
- **Database**: PostgreSQL with Row Level Security (RLS)

## 📋 Prerequisites

- Node.js 18+ and npm
- A Supabase account and project ([Create one here](https://supabase.com))

## 🛠️ Quick Start

### ⚠️ Important: Environment & Secrets

- **Never commit your real `.env.local` or any secrets to GitHub.**
- Only share `.env.example` (template) for documentation.
- Before publishing, double-check your repo for any secrets or sensitive info.

### ✅ Final Checklist Before Publishing

- [x] No `.env.local` or secrets in the repo
- [x] No local logs, temp files, or `node_modules`
- [x] Only essential documentation (`README.md`, `.env.example`, `DEPLOYMENT.md`)
- [x] Source code is clean and production-ready
- [x] All unnecessary files removed

### 1. Clone and Install

```bash
git clone https://github.com/ashbuild/smart-ref-tracker.git
cd smart-reference-app
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env.local
```

Edit `.env.local` with your Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Database Setup

In your Supabase SQL Editor, run the complete setup script:

```sql
-- Copy and paste the contents of sql/setup.sql
-- This creates all tables, policies, and triggers
```

The setup script includes:
- ✅ **Tables Creation**: departments, profiles, patient_references
- ✅ **Sample Data**: 28 medical departments with placeholder on-call numbers
- ✅ **Row Level Security**: Secure access policies
- ✅ **Realtime Subscriptions**: Live updates
- ✅ **Automatic Triggers**: Profile creation on user registration

### 4. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to access the application.

## 📁 Project Structure

```
smart-reference-app/
├── public/                     # Static assets and icons
├── sql/
│   └── setup.sql              # Complete database setup script
└── src/
    ├── app/                   # Next.js App Router
    │   ├── api/               # API routes (health, logging)
    │   ├── dashboard/         # Main dashboard page
    │   ├── login/             # Authentication pages
    │   ├── register/          
    │   ├── layout.tsx         # Root layout with providers
    │   └── page.tsx           # Landing page
    ├── components/            # React components
    │   ├── ui/                # Reusable UI components
    │   ├── CreateReferenceModal.tsx
    │   ├── ReferencesTable.tsx
    │   ├── OnCallListView.tsx
    │   ├── UpdateMyDepartmentOnCall.tsx
    │   ├── Notifications.tsx
    │   ├── ErrorBoundary.tsx
    │   └── ...
    ├── contexts/              # React contexts
    │   ├── AuthContext.tsx    # Authentication state
    │   ├── NetworkContext.tsx # Network status
    │   └── AppConfigContext.tsx
    ├── hooks/
    │   └── useSupabase.ts     # Custom Supabase hooks
    ├── lib/
    │   ├── supabase.ts        # Supabase client configuration
    │   └── utils.ts           # Utility functions
    ├── providers/             # Context providers
    ├── types/                 # TypeScript definitions
    └── utils/                 # Utility functions
```

## 🗄️ Database Schema

### Core Tables

**departments**
```sql
id SERIAL PRIMARY KEY
name TEXT UNIQUE NOT NULL           -- Department name
on_call_number TEXT NOT NULL        -- Phone number for WhatsApp
on_call_name TEXT DEFAULT ''        -- Display name for on-call person
```

**profiles**
```sql
id UUID PRIMARY KEY                 -- References auth.users(id)
name TEXT NOT NULL                  -- User's full name
department_id INTEGER NOT NULL      -- FK to departments(id)
```

**patient_references**
```sql
id SERIAL PRIMARY KEY
patient_id TEXT NOT NULL            -- Hospital patient ID
patient_name TEXT NOT NULL          -- Patient's name
provisional_diagnosis TEXT NOT NULL -- Current diagnosis
admitted_dept TEXT NOT NULL         -- Admitting department
reason TEXT NOT NULL                -- Reason for reference
status TEXT DEFAULT 'SENT'          -- SENT, SEEN, ACKNOWLEDGED
created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
from_user_id UUID                   -- References profiles(id)
to_department_id INTEGER            -- FK to departments(id)
```

### Security Policies

- **Departments**: Publicly readable (needed for registration)
- **Profiles**: Users can only access their own profile
- **References**: 
  - Users can create references
  - Users can view references they sent
  - Users can view references sent to their department
  - Only receiving department can update reference status

## 🎯 Key Features Deep Dive

### 1. Reference Management
- **Create**: Fill patient details, select target department
- **Track**: Monitor status changes in real-time
- **Update**: Mark references as seen/acknowledged
- **Search**: Filter by patient, department, status, or date

### 2. WhatsApp Integration
- Automatic message generation with patient details
- Direct integration with department on-call numbers
- One-click messaging to notify receiving department

### 3. Department On-Call Management
- View all department on-call numbers
- Update your own department's on-call information
- Real-time synchronization across all users

### 4. Real-time Notifications
- Instant alerts for new references
- Unread count badges
- Department-specific notifications

### 5. Responsive Design
- Mobile-first approach
- Adaptive UI components
- Touch-friendly interface
- Cross-platform compatibility

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anonymous key | ✅ |

### Supabase Configuration

1. **Authentication**: Enable email authentication
2. **Database**: Run the setup.sql script
3. **Realtime**: Ensure patient_references table is added to realtime publication
4. **Policies**: RLS policies are automatically created by the setup script

## 🚀 Deployment

### Deploy to Vercel (Recommended)

1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy automatically on every push to main

### Other Platforms

The application is a standard Next.js app and can be deployed to:
- Netlify
- AWS Amplify
- Railway
- DigitalOcean App Platform

## 🔍 API Endpoints

- `/api/health` - Health check endpoint
- `/api/log` - Client-side error logging

## 🧪 Testing

```bash
# Lint code
npm run lint

# Build for production
npm run build

# Start production server
npm start
```

## 📱 Mobile Experience

The application is fully responsive and provides:
- Touch-friendly interface
- Optimized layouts for small screens
- Swipe gestures for navigation
- Mobile-specific UI patterns

## 🔐 Security Features

- Row Level Security (RLS) policies
- Secure authentication with Supabase Auth
- Protected API routes
- Input validation and sanitization
- CSRF protection
- Secure session management

## 🐛 Troubleshooting

### Common Issues

**Database Connection Issues**
- Verify Supabase URL and anon key in `.env.local`
- Check Supabase project status
- Ensure database setup script has been run

**WhatsApp Integration Not Working**
- Verify phone numbers are in correct format
- Check browser popup blockers
- Test with different browsers

**Real-time Updates Not Working**
- Confirm realtime is enabled in Supabase
- Check browser console for connection errors
- Verify RLS policies allow data access

**Profile Loading Errors**
- Ensure user profile exists in profiles table
- Check department_id foreign key relationship
- Run database setup script if missing

### Getting Help

1. Check the browser console for errors
2. Verify Supabase dashboard for any issues
3. Test with a fresh database setup
4. Check network connectivity

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Test thoroughly
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/) and [Supabase](https://supabase.com/)
- UI components styled with [Tailwind CSS](https://tailwindcss.com/)
- Icons by [Lucide](https://lucide.dev/)
- State management with [TanStack Query](https://tanstack.com/query)

---

**Made for healthcare professionals to streamline inter-departmental communication and patient care coordination.**
## License

MIT — see [LICENSE](LICENSE).
