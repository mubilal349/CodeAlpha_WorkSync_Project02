# WorkSync — Better teamwork, together.

WorkSync is a full-stack collaborative project management application designed to help teams organize work, manage projects, track tasks, and collaborate efficiently in one centralized workspace.

It provides workspace-based collaboration, project and task management, team communication, file attachments, notifications, and real-time updates.

## Features

### 1. Authentication and User Management

- User registration and login.
- JWT-based authentication.
- Protected application routes.
- Authenticated user information.

### 2. Workspace Management

- Create and manage workspaces.
- Workspace ownership and administration.
- Invite members through email invitations.
- Accept workspace invitations.
- Manage workspace membership and roles.
- View workspace members.

### 3. Project Management

- Create and manage projects within workspaces.
- Organize project-related tasks.
- Collaborate with workspace members.
- Track project progress.

### 4. Task Management

- Create and manage tasks.
- Update task information and status.
- Assign and organize work.
- View detailed task information.
- Add comments to tasks.
- Track task activity.

### 5. Task Attachments

- Upload files to tasks.
- Support images, PDF documents, Office documents, text files, spreadsheets, presentations, and ZIP files.
- Store uploaded files using Cloudinary.
- View and manage task attachments.
- Restrict attachment deletion based on uploader and workspace permissions.
- Enforce a 10 MB upload limit.

### 6. Notifications

- Receive notifications about workspace, project, and task activities.
- View unread notification counts.
- Mark individual notifications as read.
- Mark all notifications as read.
- Delete individual notifications or clear all notifications.

### 7. Real-Time Collaboration

- Socket.IO integration.
- Real-time communication for supported application events.
- Collaborative updates without repeatedly refreshing the application.

### 8. Responsive User Interface

- Responsive layouts for desktop, tablet, and mobile.
- Reusable React components.
- Tailwind CSS styling.
- Consistent application navigation and user experience.

## Technology Stack

| Area                    | Technologies                     |
| ----------------------- | -------------------------------- |
| Frontend                | React 19, Vite                   |
| Styling                 | Tailwind CSS v4                  |
| Routing                 | React Router                     |
| State Management        | Zustand                          |
| HTTP Client             | Axios                            |
| Backend                 | Node.js, Express.js              |
| Database                | MongoDB, Mongoose                |
| Authentication          | JSON Web Tokens (JWT)            |
| Real-Time Communication | Socket.IO                        |
| File Storage            | Cloudinary                       |
| Email                   | SMTP, Ethereal Email for testing |
| Icons                   | Lucide React                     |
| Date Formatting         | date-fns                         |
| Backend Testing         | Vitest                           |

## Project Structure

```text
WorkSync/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── stores/
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   └── ...
│   ├── tests/
│   ├── package.json
│   └── vitest.config.js
│
├── .gitignore
└── README.md
```

_This is a high-level structure; individual files and folders may differ as development continues._

## Getting Started

### Prerequisites

Install the following before running WorkSync:

- Node.js (LTS recommended)
- npm
- MongoDB Atlas account or a local MongoDB instance
- Cloudinary account
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd WorkSync
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with your repository's actual URL.

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `backend` directory.

Configure the environment variables required by your backend:

```env
PORT=5002

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=your_ethereal_email
SMTP_PASS=your_ethereal_password
```

Use the exact variable names expected by your backend configuration. Never commit real credentials or secret values to GitHub.

### 4. Start the Backend

```bash
npm run dev
```

The backend runs on:

```text
http://127.0.0.1:5002
```

API base path:

```text
/api/v1
```

### 5. Install Frontend Dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### 6. Configure Frontend Environment Variables

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_URL=http://127.0.0.1:5002/api/v1
```

### 7. Start the Frontend

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Testing

### Backend Tests

Navigate to the backend directory:

```bash
cd backend
```

Run the complete backend test suite:

```bash
npm test
```

The project includes database/API and Socket.IO test suites.

To run database tests separately:

```bash
npm run test:database
```

To run Socket.IO tests separately:

```bash
npm run test:socket
```

### Frontend Production Build

Navigate to the frontend directory:

```bash
cd frontend
```

Run:

```bash
npm run build
```

## File Storage

WorkSync uses Cloudinary to store uploaded task attachments and other supported uploaded content.

The backend validates file types and sizes before processing uploads.

Never expose Cloudinary API secrets in frontend code.

## Email Configuration

WorkSync uses SMTP for email delivery.

Ethereal Email can be used during development to test email functionality without sending actual emails to recipients.

Ethereal inbox:

https://ethereal.email/messages

## Security Considerations

- JWT-based authentication.
- Protected API routes.
- Server-side authorization checks.
- Workspace and membership permission validation.
- File type and file size validation.
- Environment variables for sensitive credentials.
- Cloudinary-based file storage.

## Development Status

WorkSync is an actively developed full-stack project.

The implementation includes authentication, workspace collaboration, project and task management, notifications, real-time functionality, and task attachment management.

Additional improvements, testing, and UI refinements continue as development progresses.

## Future Improvements

Potential areas for further development include:

- Advanced project analytics and reporting.
- Enhanced task filtering and search.
- More detailed activity history.
- Additional collaboration features.
- Expanded automated frontend testing.
- Production deployment and performance optimization.

## Author

**Muhammad Bilal**

Full-Stack Web Developer

## License

This project is developed for learning and portfolio purposes. Add a formal license if you intend to distribute or reuse the project under specific terms.
