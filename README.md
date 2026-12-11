# ViralLens

**AI-Powered PDF Document Analysis and Question Answering Platform**

ViralLens is a full-stack web application that allows users to upload PDF documents, process their content, and ask questions using AI. It combines document processing, vector search, and Google's Gemini AI to provide context-aware answers based on uploaded documents.

## Overview

ViralLens is designed to make document analysis easier and faster.

Instead of manually searching through lengthy PDF files, users can upload their documents and interact with their content through an AI-powered question-answering interface.

The application uses a retrieval-based approach to find relevant document content before generating answers with Gemini AI.

## Key Features

### Authentication
- User registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Protected API routes.
- User-specific document access.

### PDF Document Management
- Upload PDF documents.
- Maximum upload size: 10 MB.
- Extract text from PDF documents.
- Split extracted text into smaller chunks.
- Store document metadata and processed content.
- View uploaded documents.
- Delete documents.
- User-specific document management.

### AI-Powered Document Search
- Ask questions about uploaded documents.
- Retrieve relevant document chunks using vector similarity search.
- Generate context-aware answers using Google Gemini.
- Display relevant document sources with answers.
- Track AI search usage.
- Limit of 3 successful AI searches per user in a rolling 24-hour period.

### Cloud Storage
- Store PDF files in Supabase Storage.
- Private storage bucket.
- User-specific storage paths.
- Document metadata remains in Neon PostgreSQL.

### Dashboard
- View total uploaded documents.
- View ready documents.
- Monitor document chunks.
- Track remaining AI searches.
- Manage uploaded documents.

## Technology Stack

### Frontend
- Next.js
- React.js
- TypeScript
- Tailwind CSS

### Backend
- Node.js
- Express.js
- TypeScript
- REST API
- JWT Authentication
- Multer
- bcrypt

### Database and Storage
- Neon PostgreSQL
- pgvector
- Supabase Storage

### Artificial Intelligence
- Google Gemini API
- Gemini Embeddings
- Vector Similarity Search
- Retrieval-Augmented Generation (RAG)

### Development Tools
- Git
- GitHub
- Visual Studio Code
- npm

## System Architecture

ViralLens follows a frontend-backend architecture.

1. The user interacts with the Next.js frontend.
2. The frontend communicates with the Express backend through REST APIs.
3. JWT authentication protects user-specific operations.
4. Uploaded PDFs are temporarily processed by the backend.
5. PDF text is extracted and divided into smaller chunks.
6. Document embeddings are generated for semantic retrieval.
7. PDF files are stored in a private Supabase Storage bucket.
8. Document metadata, chunks, and embeddings are stored in Neon PostgreSQL.
9. When a user asks a question, relevant document chunks are retrieved using vector similarity search.
10. Google Gemini generates an answer using the retrieved context.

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
│   └── tsconfig.json
│
├── .gitignore
└── README.md
```

## Database

ViralLens uses Neon PostgreSQL with the pgvector extension.

The application includes the following main tables:

| Table | Purpose |
|---|---|
| users | User accounts and authentication data |
| documents | Uploaded document information |
| document_chunks | Extracted and divided PDF content |
| document_embeddings | Vector embeddings for semantic search |
| chat_sessions | Chat session records |
| chat_messages | Conversation message records |
| ai_search_usage | AI search usage tracking |

## API Endpoints

Base URL:

```text
http://localhost:5000/api
```

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/signup | Register a new user |
|



Copyright (c) 2026 Nikhil Kumar Yadav

All Rights Reserved.

This project and its source code are the intellectual property of Nikhil Kumar Yadav.

Unauthorized copying, modification, distribution, or commercial use of this project, in whole or in part, is strictly prohibited without prior written permission from the copyright owner.
