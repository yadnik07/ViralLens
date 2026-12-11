# AI Usage Documentation – ViralLens

## 1. AI Tool Used

ChatGPT (OpenAI) was used as an AI development assistant during the development of ViralLens.

## 2. How AI Was Used

ChatGPT assisted with:

- Understanding application architecture.
- Frontend and backend development guidance.
- RAG implementation concepts.
- PDF text extraction and document chunking.
- Gemini API integration.
- PostgreSQL and pgvector configuration.
- Supabase Storage integration.
- Authentication and API debugging.
- Deployment troubleshooting.
- README and technical documentation.

## 3. Example Development Prompts

Examples of prompts used during development:

- Explain how to build a PDF question-answering application using Next.js and Express.
- Help troubleshoot API communication between frontend and backend.
- Explain how to implement semantic search using PostgreSQL and pgvector.
- Help configure Gemini API and Supabase Storage.
- Help debug authentication and deployment issues.

These are representative examples, not verbatim copies of every conversation.

## 4. AI Error and Verification

AI suggestions were checked against actual source code, terminal output, application behaviour, and deployment logs.

During deployment troubleshooting, an authentication request was missing the `/api` prefix. The backend route configuration showed that authentication routes were mounted under `/api/auth`. The endpoint was corrected after checking the actual backend configuration.

This example demonstrates the importance of verifying AI-generated suggestions instead of accepting them blindly.

## 5. Developer Responsibility

ChatGPT was used as a supporting development tool. I reviewed and tested the implementation and made the final technical decisions.

## 6. Limitations of AI Assistance

AI-generated suggestions can be incomplete or incorrect. All important recommendations must be verified against the actual project implementation.

---

**Project:** ViralLens  
**Developer:** Nikhil Kumar Yadav  
**AI Assistant:** ChatGPT (OpenAI)