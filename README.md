# CareBridge+ Frontend 🏥

Welcome to the **CareBridge+** Frontend. This is a modern, high-performance healthcare management interface built with React 19 and Tailwind CSS v4.

## 🚀 Technology Stack

*   **Framework**: [React 19](https://react.dev/) (Vite)
*   **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) (High-performance, modern CSS)
*   **Icons**: [Lucide React](https://lucide.dev/)
*   **Animations**: [Framer Motion](https://www.framer.com/motion/)
*   **State Management**: React Hooks & Context
*   **Networking**: Native Fetch API with polling for real-time updates

## 📂 Architecture

The project follows a centralized component structure:

*   `src/components/panels/`: Contains dashboard interfaces for Admin, Hospital, Clinic, and Users.
*   `src/components/auth/`: Contains Login and Registration flows.
*   `src/components/ui/`: Contains reusable UI components like modals and error boundaries.
*   `src/services/apiService.ts`: A unified service layer that bridges the frontend components with the Node.js backend.

## 🛠️ Getting Started

### Prerequisites
*   Node.js (v18 or higher)
*   npm

### Installation
```bash
# Install dependencies
npm install

# Start development server (Port 5173)
npm run dev
```

### Building for Production
```bash
# Create production build
npm run build

# Preview build
npm run preview
```

## 📡 Backend Communication
The frontend is configured to proxy all `/api` requests to the backend running on `localhost:3000`. This configuration can be found in `vite.config.ts`.

---
*Part of the CareBridge+ Ecosystem*
