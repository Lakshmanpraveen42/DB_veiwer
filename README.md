# DBView

**DBView** is a professional, industrial-grade data governance and orchestration dashboard. It provides a unified control plane to manage, explore, and query distributed data lakes spanning **PostgreSQL** relational databases and **Qdrant** vector databases.

![DBView Dashboard](./.agent/screenshots/dashboard.png) *(Preview placeholder)*

## 🚀 Features

- **Multi-Database Support**: Connect to and seamlessly switch between PostgreSQL clusters and Qdrant vector databases.
- **Active Data Nodes Grid**: An intelligent dashboard that deduplicates endpoints and displays the health and status of your connected infrastructure.
- **Data Explorer**: A tree-view sidebar that allows for rapid drill-down into specific schemas, tables, and vector collections.
- **Data-Dense Tables**: An optimized data viewing experience utilizing `Fira Code` typography and custom glassmorphic aesthetics. Edit cell data dynamically via built-in cell editors.
- **Connection Management**: Securely store, manage, and delete backend database connections.
- **Secure Authentication**: Built-in SQLite user authentication isolating connection credentials securely on the backend.

## 🛠️ Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS v4, Lucide Icons, Framer Motion
- **Backend**: Node.js, Express, SQLite3, Axios
- **Database Drivers**: `pg` (PostgreSQL), `@qdrant/js-client-rest` (Qdrant)

## 📦 Installation & Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- A running instance of PostgreSQL and/or Qdrant to connect to.

### 1. Clone and Install
Clone the repository and install the dependencies for both the frontend and the backend:
```bash
git clone https://github.com/yourusername/DBView.git
cd DBView
npm install
cd server
npm install
cd ..
```

### 2. Start the Application
DBView runs using two parallel servers (the Vite frontend dev server and the Node backend API). You can start both simultaneously:

```bash
# Starts both the React frontend and the Express backend
npm run dev
```

- **Frontend**: Available at `http://localhost:5173`
- **Backend API**: Runs locally on `http://localhost:3001`

### 3. Usage
1. Open `http://localhost:5173` in your browser.
2. Register a new user account.
3. Click **Add Connection** in the bottom left to connect a new Postgres or Qdrant cluster.
4. View your connected infrastructure in the **Data Explorer** grid.
5. Click a node card to initialize the data plane and begin querying tables/collections.

## 🔒 Security
- **Local Credentials**: Database credentials (e.g., Qdrant API keys, Postgres passwords) are securely stored in the local SQLite backend (`server/connections.db`). They are never exposed directly to the browser client or saved in plain text in browser local storage.
- **Multi-tenant isolation**: The internal SQLite database requires user authentication, ensuring that each DBView user only sees their specific database connections.

## 🤝 Contributing
Contributions, issues, and feature requests are welcome. Feel free to check the issues page if you want to contribute.

## 📝 License
This project is licensed under the MIT License.
