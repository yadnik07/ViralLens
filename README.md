# ViralLens – AI-Powered PDF Document Analysis Platform

ViralLens is a full-stack, AI-powered document analysis application that allows users to upload PDF documents, extract and process their content, and ask questions using artificial intelligence.

It combines PDF text extraction, document chunking, vector embeddings, semantic search, and Google's Gemini AI to provide context-aware answers based on uploaded documents.

The application is designed to make reading, searching, and understanding lengthy PDF documents faster and easier.

## Features

- **User Authentication:** Register and log in securely using email and password.
- **JWT Authentication:** Protect user-specific routes using JSON Web Tokens.
- **PDF Upload:** Upload PDF documents with a maximum file size of 10 MB.
- **PDF Text Extraction:** Extract text and page information from uploaded PDF files.
- **Document Processing:** Divide extracted PDF content into smaller chunks for efficient retrieval.
- **Vector Embeddings:** Generate document embeddings for semantic search.
- **AI-Powered Question Answering:** Ask questions about uploaded documents using Google Gemini.
- **Context-Aware Responses:** Retrieve relevant document chunks before generating AI answers.
- **Source References:** Display relevant document sources with AI-generated answers.
- **Document Management:** View and delete uploaded documents.
- **User-Specific Documents:** Each authenticated user can access only their own documents.
- **Dashboard:** View document statistics, processing status, total chunks, and remaining AI searches.
- **AI Search Usage Tracking:** Track successful AI searches for each user.
- **Daily Search Limit:** Allows 3 successful AI searches per user within a rolling 24-hour period.
- **Cloud PDF Storage:** Store uploaded PDF files in a private Supabase Storage bucket.
- **Database Management:** Store user accounts, document metadata, chunks, embeddings, and application records in PostgreSQL.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React.js |
| Frontend Language | TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Backend Language | TypeScript |
| Database | PostgreSQL (Neon) |
| Vector Database Extension | pgvector |
| Database Driver | node-postgres (`pg`) |
| Authentication | JWT |
| Password Hashing | bcryptjs |
| AI Integration | Google Gemini API |
| Embeddings | Gemini Embedding Model |
| PDF Processing | pdf-parse |
| File Upload | Multer |
| Cloud File Storage | Supabase Storage |
| Development | npm, Git, GitHub |
| Deployment (Planned) | Vercel, Render |

## Project Structure

```text
ViralLens/
│
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   │   └── auth.middleware.ts
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   ├── chat.routes.ts
│   │   │   └── document.routes.ts
│   │   │
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   ├── chunk.service.ts
│   │   │   ├── database.service.ts
│   │   │   ├── document.service.ts
│   │   │   ├── gemini.service.ts
│   │   │   ├── pdf.service.ts
│   │   │   ├── search.service.ts
│   │   │   ├── storage.service.ts
│   │   │   └── vector.service.ts
│   │   │
│   │   └── server.ts
│   │
│   ├── package.json
│   ├── package-lock.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── chat/
│   │   │   │   └── page.tsx
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   ├── signup/
│   │   │   │   └── page.tsx
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   │
│   │   └── components/
│   │       └── AuthProvider.tsx
│   │
│   ├── package.json
│   ├── package-lock.json
│   ├── next.config.ts
│   └── tsconfig.json
│
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the application:

- Node.js 18 or newer
- npm
- Git
- Neon PostgreSQL account
- Supabase account
- Google Gemini API key

Verify the installations:

```bash
node --version
npm --version
git --version
```

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/yadnik07/ViralLens.git
cd ViralLens
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Install frontend dependencies

Open another terminal from the project root:

```bash
cd frontend
npm install
```

## Database Setup

ViralLens uses Neon PostgreSQL as its primary database and the pgvector extension for vector similarity search.

### 1. Create a Neon PostgreSQL Database

Create a PostgreSQL project in Neon and obtain its connection string.

Configure the connection string in the backend environment file.

### 2. Enable pgvector

Execute the following SQL command in your Neon SQL Editor:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### 3. Database Tables

The application uses the following main tables:

| Table | Purpose |
|---|---|
| users | Stores registered user accounts |
| documents | Stores uploaded document metadata |
| document_chunks | Stores extracted and chunked PDF content |
| document_embeddings | Stores vector embeddings |
| chat_sessions | Stores chat session records |
| chat_messages | Stores chat messages and source information |
| ai_search_usage | Tracks successful AI search usage |

**Note:** Database schema and migration scripts must be maintained separately according to the backend database implementation.

## Supabase Storage Setup

ViralLens uses Supabase Storage to store uploaded PDF files.

### Configuration

1. Create a Supabase project.
2. Open the Storage section.
3. Create a bucket named:

```text
virallens-documents
```

4. Keep the bucket private.
5. Configure the maximum file size to 10 MB.
6. Restrict accepted file types to `application/pdf`.

Uploaded documents are stored using user-specific storage paths.

Example:

```text
virallens-documents/
└── user-id/
    └── document-id.pdf
```

The actual PDF files are stored in Supabase Storage, while document metadata and processed content remain in Neon PostgreSQL.

## Environment Configuration

Create an environment file inside the backend directory.

```text
backend/.env
```

Add the following environment variables:

```env
PORT=5000

DATABASE_URL=your_neon_database_url

JWT_SECRET=your_long_random_jwt_secret

GEMINI_API_KEY=your_google_gemini_api_key

SUPABASE_URL=your_supabase_project_url

SUPABASE_SECRET_KEY=your_supabase_secret_key

SUPABASE_BUCKET=virallens-documents
```

**Important:**

- Never commit actual `.env` files to GitHub.
- Never expose API keys or database credentials in frontend code.
- Keep Supabase Secret keys exclusively on the backend.
- Use a strong and unique JWT secret.
- Configure production environment variables separately.

## Running the Application

ViralLens requires the frontend and backend to run separately.

### 1. Start the Backend Server

Open a terminal:

```bash
cd backend
npm run dev
```

The backend API server runs at:

```text
http://localhost:5000
```

### 2. Start the Frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

The frontend application runs at:

```text
http://localhost:3000
```

Open the frontend URL in your browser.

## Application Workflow

The main document processing workflow is:

1. User registers or logs in.
2. User uploads a PDF document.
3. Backend validates the uploaded file.
4. PDF text is extracted.
5. Extracted content is divided into smaller chunks.
6. Document embeddings are generated.
7. Original PDF is uploaded to private Supabase Storage.
8. Document metadata, chunks, and embeddings are saved in Neon PostgreSQL.
9. The document becomes available for AI-powered search.
10. User submits a question about the selected document.
11. Relevant document chunks are retrieved through vector similarity search.
12. Gemini generates an answer using the retrieved document context.
13. The answer and relevant source information are returned to the frontend.

## API Documentation

All protected endpoints require JWT authentication.

Include the following header in authenticated requests:

```http
Authorization: Bearer <JWT_TOKEN>
```

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register a new user |
| POST | `/api/auth/signin` | Log in a user |
| GET | `/api/auth/me` | Get authenticated user details |

### Document APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/documents/upload` | Upload and process a PDF |
| GET | `/api/documents` | Retrieve the user's documents |
| GET | `/api/documents/:id` | Retrieve document details |
| DELETE | `/api/documents/:id` | Delete a document |

### AI Chat APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/chat/usage` | Retrieve AI search usage |
| POST | `/api/chat/ask` | Ask a question about a document |

### AI Search Usage

ViralLens currently allows:

- 3 successful AI searches per user.
- A rolling 24-hour usage window.
- Failed AI requests are not counted as successful searches.
- PDF uploads and document management do not consume AI search requests.

## AI Processing and Search

ViralLens uses a Retrieval-Augmented Generation (RAG) approach.

The process consists of three major stages:

### 1. Document Processing

PDF files are processed to extract text. The extracted content is divided into smaller chunks to make document retrieval more efficient.

### 2. Semantic Search

The application generates vector embeddings and stores them using PostgreSQL with pgvector.

When a user asks a question, the system searches for relevant document chunks using vector similarity.

### 3. Answer Generation

The retrieved document context is provided to Google Gemini, which generates a context-aware answer.

This approach helps the application answer questions using the contents of uploaded documents rather than relying only on general AI knowledge.

## Running Tests and Type Checking

Run the following command from the backend directory:

```bash
npx tsc --noEmit
```

This checks the backend TypeScript code without generating compiled output.

Install and run frontend or backend tests according to their respective package scripts.

## Current Limitations

- Maximum PDF upload size is 10 MB.
- Scanned PDFs containing only images require OCR support.
- Only PDF documents are currently supported.
- AI search availability depends on Google Gemini API quota and availability.
- AI search is limited to 3 successful requests per user within a rolling 24-hour period.
- Cloud storage and AI services require valid external service credentials.

## Notes

### Assumptions

1. **Document Ownership:** Each document belongs to the authenticated user who uploaded it.
2. **Storage:** Original PDF files are stored in a private Supabase Storage bucket.
3. **Database:** Neon PostgreSQL is the primary application database.
4. **Vector Search:** pgvector is used to store and retrieve document embeddings.
5. **AI Responses:** Answers are generated using relevant retrieved document content.
6. **File Validation:** Only PDF files up to 10 MB are accepted.
7. **Search Usage:** Only successful AI answers count toward the user's rolling 24-hour search limit.
8. **Authentication:** Protected endpoints require a valid JWT.
9. **Scanned PDFs:** OCR is not currently implemented.

## Screenshots and Demo

Application screenshots can be maintained in:

```text
docs/screenshots/
```

Suggested screenshots:

1. Registration page
2. Login page
3. Main dashboard
4. PDF upload interface
5. Uploaded document list
6. AI chat interface
7. AI-generated answer with source references

**Live Application:** _Add deployment URL here._

**Demo Recording:** _Add recording link here._

## What I Would Improve With More Time

- Add OCR support for scanned PDF documents.
- Support additional document formats such as DOCX and TXT.
- Add advanced document search and filtering.
- Improve source references with page-level navigation.
- Add streaming AI responses.
- Improve document preview and reading experience.
- Add document processing progress indicators.
- Introduce more advanced vector retrieval and ranking.
- Add stronger API rate limiting and monitoring.
- Improve production logging and error handling.
- Add comprehensive backend and frontend automated tests.
- Introduce background processing for large PDF documents.
- Add support for multiple documents in a single AI query.

## Deployment

Planned hosting architecture:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Neon PostgreSQL |
| PDF Storage | Supabase Storage |

Deployment configuration and production environment variables will be maintained separately.

## License

Copyright (c) 2026 Nikhil Kumar Yadav

All Rights Reserved.

This project and its source code are the intellectual property of Nikhil Kumar Yadav.

Unauthorized copying, modification, distribution, or commercial use of this project, in whole or in part, is prohibited without prior written permission from the copyright owner.

## Author

**Nikhil Kumar Yadav**

GitHub: https://github.com/yadnik07

---

*ViralLens – Making document understanding smarter with AI.*
