# ViralLens – AI-Powered PDF Document Analysis

ViralLens is a full-stack, AI-powered PDF document analysis and question-answering platform. It allows users to upload PDF documents, extract and process their content, and ask questions using **Cloudflare Workers AI**.

The application combines PDF text extraction, document chunking, vector embeddings, semantic search, and AI-generated responses to help users understand lengthy documents more efficiently.

ViralLens uses a Retrieval-Augmented Generation (RAG) workflow to retrieve relevant document content before generating context-aware answers.

## Live Application

- **Frontend:** https://virallens-app.netlify.app
- **Backend API:** https://virallens-backend-nz1w.onrender.com
- **GitHub Repository:** https://github.com/yadnik07/ViralLens

## Features

- **User Authentication:** Register and log in securely using email and password.
- **JWT Authentication:** Protect user-specific routes using JSON Web Tokens.
- **PDF Upload:** Upload PDF documents with a maximum file size of 10 MB.
- **PDF Text Extraction:** Extract readable text and page information from uploaded PDF files.
- **Document Processing:** Divide extracted PDF content into smaller chunks for efficient retrieval.
- **Vector Embeddings:** Generate document embeddings for semantic search.
- **AI-Powered Question Answering:** Ask questions about uploaded documents using Cloudflare Workers AI.
- **Context-Aware Responses:** Retrieve relevant document chunks before generating AI answers.
- **Source References:** Display relevant document sources and page numbers with AI-generated answers.
- **Document Management:** View and delete uploaded documents.
- **No Application-Level Daily Search Limit:** Users can ask questions without the previous three-search-per-day application restriction.

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | Next.js, React.js, TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Backend Language | TypeScript |
| Database | Neon PostgreSQL |
| Vector Search | pgvector |
| AI Provider | Cloudflare Workers AI |
| Large Language Model | Llama 3.3 70B Instruct FP8 Fast |
| Embedding Model | BGE Base English v1.5 |
| File Storage | Supabase Storage |
| Authentication | JWT, bcryptjs |
| PDF Processing | pdf-parse |
| File Upload | Multer |
| Frontend Hosting | Netlify |
| Backend Hosting | Render |

## AI Models and Integration

ViralLens uses Cloudflare Workers AI for document-based question answering and vector embedding generation.

### 1. Large Language Model (LLM)

**Model:** Llama 3.3 70B Instruct FP8 Fast

**Model ID:**
```text
@cf/meta/llama-3.3-70b-instruct-fp8-fast
```

**Purpose:**
- Generate answers to user questions.
- Understand retrieved document context.
- Produce context-aware responses.
- Answer using the relevant information extracted from uploaded PDFs.

### 2. Embedding Model

**Model:** BGE Base English v1.5

**Model ID:**
```text
@cf/baai/bge-base-en-v1.5
```

**Purpose:**
- Convert document chunks into vector embeddings.
- Convert user questions into embeddings.
- Support semantic similarity search.
- Retrieve relevant document content for the RAG pipeline.

### 3. AI Provider

**Cloudflare Workers AI**

Cloudflare Workers AI provides the inference infrastructure used by ViralLens for LLM responses and embedding generation.

The application uses separate models for language generation and embeddings.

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
│   │   │   ├── cloudflare.service.ts
│   │   │   ├── database.service.ts
│   │   │   ├── document.service.ts
│   │   │   ├── pdf.service.ts
│   │   │   ├── search.service.ts
│   │   │   ├── storage.service.ts
│   │   │   └── vector.service.ts
│   │   │
│   │   └── server.ts
│   │
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── chat/
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   │
│   │   └── components/
│   │       └── AuthProvider.tsx
│   │
│   ├── package.json
│   └── next.config.ts
│
├── .gitignore
└── README.md
```

## Prerequisites

Before running the application locally, make sure you have:

- Node.js installed.
- npm installed.
- A Cloudflare account with Workers AI access.
- A Cloudflare Account ID and API token with the required Workers AI permissions.
- A Neon PostgreSQL database with pgvector enabled.
- A Supabase project with a private Storage bucket.

## Installation

Clone the repository:

```bash
git clone https://github.com/yadnik07/ViralLens.git
```

Navigate to the project directory:

```bash
cd ViralLens
```

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory.

Configure the following environment variables:

```env
PORT=5000

CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token

DATABASE_URL=your_neon_database_url
JWT_SECRET=your_jwt_secret

SUPABASE_URL
SUPABASE_SECRET_KEY
SUPABASE_BUCKET=virallens-documents

FRONTEND_URL=http://localhost:3000
```

Never commit your actual API tokens, database credentials, or secret keys to GitHub.

### Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
npm install
```

Create a `.env.local` file inside the `frontend` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Database Setup

ViralLens uses Neon PostgreSQL with the pgvector extension.

Enable pgvector in your Neon SQL Editor:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

The application uses database tables for:

- Users
- Documents
- Document chunks
- Document embeddings
- Chat sessions
- Chat messages

The application database must have the required schema before running the APIs.

## Supabase Storage Setup

1. Create a Supabase project.
2. Open Storage.
3. Create a private bucket named `virallens-documents`.
4. Set the maximum file size to 10 MB.
5. Allow PDF files (`application/pdf`).
6. Add the Supabase project URL and secret key to the backend environment variables.

The backend handles PDF uploads and stores the files in Supabase Storage.

## Running the Application

### Start Backend

From the `backend` directory:

```bash
npm run dev
```

The backend will run at:

```text
http://localhost:5000
```

### Start Frontend

From the `frontend` directory:

```bash
npm run dev
```

The frontend will run at:

```text
http://localhost:3000
```

## API Endpoints

All API routes use the `/api` prefix.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register a new user |
| POST | `/api/auth/signin` | Log in |
| GET | `/api/auth/me` | Get authenticated user |

### Documents

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/documents/upload` | Upload a PDF |
| GET | `/api/documents` | Get user's documents |
| GET | `/api/documents/:id` | Get document details |
| DELETE | `/api/documents/:id` | Delete a document |

### Chat and AI

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/chat/ask` | Ask a question about documents |

Protected endpoints require a valid JWT Bearer token.

## Application Workflow

1. A user creates an account or logs in.
2. The user uploads a PDF document.
3. The backend validates the file and extracts readable text.
4. Extracted content is divided into smaller chunks.
5. The BGE Base English v1.5 model converts document chunks into vector embeddings.
6. Document information and embeddings are stored in Neon PostgreSQL using pgvector.
7. The original PDF is stored in Supabase Storage.
8. When a user asks a question, the system converts the question into an embedding and performs semantic search.
9. Relevant document chunks are retrieved and passed as context to the Llama 3.3 70B Instruct FP8 Fast model.
10. Cloudflare Workers AI generates a context-aware answer.
11. Relevant source references and page numbers are returned with the answer.

## AI Usage and Limits

- The application no longer enforces the previous three-search-per-24-hour limit.
- Users can continue asking questions without an application-level daily search counter.
- Actual AI availability and usage may still depend on Cloudflare Workers AI account limits, quotas, and service availability.

## Current Limitations

- Only PDF documents are supported.
- Maximum PDF upload size is 10 MB.
- Scanned PDFs and image-only documents are not supported because OCR is not implemented.
- AI response quality depends on extracted document text, retrieved context, and model capabilities.
- Cloudflare Workers AI usage is subject to the provider's applicable quotas and limits.
- Render's free service may spin down after inactivity, resulting in slower initial requests.

## Deployment

The application is deployed using:

- **Frontend:** Netlify
- **Backend:** Render
- **Database:** Neon PostgreSQL
- **File Storage:** Supabase Storage
- **AI Inference:** Cloudflare Workers AI

Production environment variables are configured separately in the respective hosting platforms. Secret keys and database credentials are not included in this repository.

## Future Improvements

- OCR support for scanned PDF documents.
- Support for additional document formats.
- Improved document summarization.
- More advanced document search and filtering.
- Improved AI response accuracy and performance.
- Additional document-processing capabilities.

## AI Development Acknowledgement

ChatGPT was used as a development assistance tool during the project, including help with understanding AI integration, debugging, implementation guidance, and documentation.

The AI-powered document question-answering functionality is implemented using Cloudflare Workers AI, with Llama 3.3 70B Instruct FP8 Fast for response generation and BGE Base English v1.5 for embedding generation.

## Author

**Nikhil Kumar Yadav**

- GitHub: https://github.com/yadnik07

## License

Copyright (c) 2026 Nikhil Kumar Yadav

All Rights Reserved.

This project and its source code are the intellectual property of Nikhil Kumar Yadav.

Unauthorized copying, modification, distribution, or commercial use of this project, in whole or in part, is prohibited without prior written permission from the copyright owner.