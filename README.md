
# Chat with Documents

## 🚀 Features
- **Semantic Search**: Uses Hugging Face embeddings (`all-MiniLM-L6-v2`) and an In-Memory Vector Store.
- **Agentic Chat**: Powered by LangChain Agents that decide when to retrieve context to answer queries.
- **Conversational History**: Backend designed to maintain conversational history. So context from the previous query is maintained for the next query.
- **Chat with Multiple documents**: Multiple PDF documents can be uploaded and chat with them.
- **FastAPI Backend**: High-performance Python backend for document processing.

---

## 🛠️ Setup Instructions

### 1. Prerequisites
- **Python 3.11+**
- **Node.js** (for serving the frontend)
- **Google Gemini API Key**: Obtain one from [Google AI Studio](https://aistudio.google.com/).

### 2. Backend Setup (Python)

1. **Create a virtual environment:**
   ```bash
   python -m venv .venv
   # On Windows: venv\Scripts\activate
   # On macOS/Linux: source .venv/bin/activate
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory or export the variable directly:
   ```bash
   export GOOGLE_API_KEY="your_gemini_api_key_here"
   ```

4. **Run the Backend:**
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```
   The backend will start at `http://localhost:8000`.

### 3. Frontend Setup (React/HTML)

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

2. **Access the app:**
   Open your browser and navigate to the address provided (usually `http://localhost:3000` or `http://localhost:5000`).

---

## How to Use

1. **Check Connection**: Look for the "Backend Live" indicator in the top header.
2. **Upload Documents**: Click the upload area in the sidebar to add PDF or text files.
3. **Wait for Indexing**: The app will chunk and embed your documents. You'll see a chunk count once ready.
4. **Chat**: Type a question in the chat box. The AI agent will use the `retrieve_context` tool to find relevant parts of your document before responding.
5. **Cite Sources**: View the source tags under AI responses to see which documents were used.

## Technical Architecture

- **Frontend**: React (v19), Tailwind CSS, Lucide Icons, ESM.sh.
- **Backend**: FastAPI, LangChain.
- **Embeddings**: `sentence-transformers/all-MiniLM-L6-v2` (Local).
- **LLM**: `gemini-2.5-flash` or `gemini-3-flash-preview` (via LangChain Google GenAI).
- **Vector Store**: `InMemoryVectorStore`.


## Architecture Overview

The system follows a **Modular RAG (Retrieval-Augmented Generation)** pattern.

**Ingestion Pipeline**: Files (PDF/Text) → `PyPDFLoader/TextLoader` → `RecursiveCharacterTextSplitter` → `HuggingFaceEmbeddings` → `InMemoryVectorStore`.

**Retrieval & Generation**: User Query → `similarity_search` → `dynamic_prompt injection` → `Gemini-3-Flash Model` → Response.

## Productionizing & Scaling (AWS/GCP/Azure)
To move from this local prototype to a hyper-scaler, I would implement the following:

- **Vector Database**: Replace `InMemoryVectorStore` with a managed service like **Pinecone**, **Milvus**, or AWS **Kendra/OpenSearch**.

- **Compute**: Deploy the `FastAPI` app via **Docker** on AWS **ECS/Fargate** or **Google Cloud Run** to allow for horizontal autoscaling.

- **Storage**: Move local temp file handling to **S3** or GCS for persistent document storage.

- **Asynchronous Processing**: Use Celery/Redis for document processing so heavy PDF parsing doesn't block the API thread.

## RAG/LLM Approach & Decisions
- **LLM**: Selected `Gemini 3 Flash` or `Gemin 2.5 Pro`. Decision: High context window and low latency, making it ideal for "flash" response times in a chat interface. And Its **free**

- **Embedding Model**: `all-MiniLM-L6-v2`. Decision: Extremely lightweight and runs locally on CPU without needing a dedicated GPU.

- **Vector Database**: `InMemoryVectorStore`. Decision: Chosen for rapid prototyping to avoid infrastructure overhead.

- **Orchestration**: `LangChain`. It provides a standardized way to bind tools and manage state.

- **Prompt Management**: Used a `@dynamic_prompt` decorator/tool. This ensures the system message is always grounded in the most relevant context retrieved from the vector store.

## Future Improvements 

- **Streaming**: Implement StreamingResponse so users see the LLM output in real-time rather than waiting for the full block.

- **Hybrid Search**: Combine vector similarity with keyword search (BM25) to improve retrieval for specific technical terms.

- **Evaluation Loop**: Integrate Ragas to measure faithfulness and answer relevancy.

- **Feedback system**: User feedback system can be implemented for taking the feedback of our system responses.

## Testing screens

![alt text](TestApp.png)