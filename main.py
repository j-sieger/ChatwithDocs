import os
import uuid
import tempfile
import shutil
from typing import List, Dict, Any
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# LangChain Imports
from langchain_community.document_loaders import PyPDFLoader
from langchain_community.document_loaders import TextLoader
from langchain_core.vectorstores import InMemoryVectorStore
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain.chat_models import init_chat_model
from langchain.tools import tool
from langchain.agents import create_agent
from langgraph.checkpoint.memory import InMemorySaver
from langchain.agents.middleware import dynamic_prompt, ModelRequest

from langchain_core.prompts import ChatPromptTemplate
from dotenv import load_dotenv
load_dotenv()


app = FastAPI()

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. Initialize Components
# Use the API key from environment variables
os.environ["GOOGLE_API_KEY"] = os.getenv("GOOGLE_API_KEY")
# Initialize Model
# model = init_chat_model("google_genai:gemini-2.5-flash-lite")
# model = init_chat_model("google_genai:gemini-2.5-pro")
model = init_chat_model("google_genai:gemini-3-flash-preview")

# Initialize Vector Store & Embeddings
embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
vector_store = InMemoryVectorStore(embeddings)

# Text Splitter Config
text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200,
    add_start_index=True,
)

class ChatRequest(BaseModel):
    query: str

# 2. Tool Definition
@tool(response_format="content_and_artifact")
def retrieve_context(query: str):
    """Retrieve relevant information from the uploaded documents to help answer user queries."""
    retrieved_docs = vector_store.similarity_search(query, k=4)
    serialized = "\n\n".join(
        (f"Source: {doc.metadata.get('source', 'Unknown')}\nContent: {doc.page_content}")
        for doc in retrieved_docs
    )
    return serialized, retrieved_docs

tools = [retrieve_context]

# prompt = (
#     "You have access to a tool that retrieves context from a blog post. "
#     "Use the tool to help answer user queries."
# )

@dynamic_prompt
def prompt_with_context(request: ModelRequest) -> str:
    """Inject context into state messages."""
    last_query = request.state["messages"][-1].text
    retrieved_docs = vector_store.similarity_search(last_query)

    docs_content = "\n\n".join(doc.page_content for doc in retrieved_docs)

    system_message = (
        "You are a helpful assistant. Use the following context in your response:"
        f"\n\n{docs_content}"
    )

    return system_message

# Initialize Agent Executor
# create_tool_calling_agent is the standard LangChain way to bind tools to a model
# agent = create_tool_calling_agent(model, tools, prompt)
# agent = create_agent(model, tools, system_prompt=prompt)
agent = create_agent(model, tools, middleware=[prompt_with_context],
                     checkpointer=InMemorySaver(),
                     )

@app.get("/health")
async def health():
    return {
        "status": "online",
        "engine": "LangChain + Gemini 2.5/3 Flash Lite",
        "documents_indexed": len(vector_store.store) if hasattr(vector_store, 'store') else "active"
    }

@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    source_id = str(uuid.uuid4())
    
    try:
        # Create a temp file to store the upload for the loader
        suffix = os.path.splitext(file.filename)[1]
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            shutil.copyfileobj(file.file, tmp)
            tmp_path = tmp.name

        # Load and Split
        if suffix.lower() == ".pdf":
            loader = PyPDFLoader(tmp_path)
            pages = loader.load()
        else:
            # Simple text loader for other types            
            loader = TextLoader(tmp_path)
            pages = loader.load()

        # Update metadata for all pages
        for page in pages:
            page.metadata["source"] = file.filename
            page.metadata["source_id"] = source_id

        chunks = text_splitter.split_documents(pages)
        
        # Index in Vector Store
        vector_store.add_documents(documents=chunks)
        
        # Cleanup
        os.remove(tmp_path)
        
        return {
            "id": source_id,
            "name": file.filename,
            "chunkCount": len(chunks),
            "status": "ready"
        }
    except Exception as e:
        print(f"Upload Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        # Invoke LangChain Agent        
        response = agent.invoke({"messages": [{"role": "user", "content": request.query}]},
                                {"configurable": {"thread_id": "1"}},
                                )
        
        # Robustly extract the final AI message
        messages = response.get("messages", [])
        if not messages:
            raise ValueError("Agent returned no messages")
            
        final_ai_message = messages[-1]
        
        # Force conversion to string to prevent React rendering issues (multimodal parts)
        answer = final_ai_message.content
        print(answer)
        if isinstance(answer, list):
            # Handle cases where content is a list of parts
            answer = "".join([part.get("text", "") if isinstance(part, dict) else str(part) for part in answer])
        else:
            answer = str(answer)                      
        
        # We perform one quick manual search just to provide UI source links
        # This ensures the frontend "Sources" chips still work
        manual_retrieval = vector_store.similarity_search(request.query, k=2)
        sources = [
            {
                "id": str(uuid.uuid4()),
                "sourceId": doc.metadata.get("source_id", ""),
                "sourceName": doc.metadata.get("source", "Unknown"),
                "content": doc.page_content[:200] + "..."
            }
            for doc in manual_retrieval
        ]
        print("Chat response:",answer)
        return {
            "answer": answer,
            "sources": sources
        }

    except Exception as e:
        print(f"Chat Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/documents")
async def clear_documents():
    global vector_store
    # Resetting by re-initializing (InMemoryVectorStore doesn't have a simple 'clear' method)
    vector_store = InMemoryVectorStore(embeddings)
    return {"status": "cleared"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
