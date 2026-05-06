"""
Jarvis Backend — FastAPI + Gemini + Whisper + Edge-TTS
"""

import os, asyncio, base64, tempfile
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import google.generativeai as genai
import edge_tts
import whisper

# ─── Config ──────────────────────────────────────────────────────────────────
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
genai.configure(api_key=GEMINI_API_KEY)

model = genai.GenerativeModel(
    model_name="gemini-1.5-flash",
    system_instruction="""Você é Jarvis, um assistente pessoal inteligente e eficiente.
Responda sempre em português brasileiro.
Seja direto, útil e levemente personalidade — como o Jarvis do Tony Stark.
Quando o usuário pedir para executar ações (WhatsApp, luzes, apps), confirme o que vai fazer.
Mantenha respostas concisas para áudio (máx 3 frases quando for resposta de voz)."""
)

whisper_model = whisper.load_model("base")

app = FastAPI(title="Jarvis API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Gerenciador de sessões de chat ──────────────────────────────────────────
sessions: dict[str, any] = {}

def get_session(session_id: str):
    if session_id not in sessions:
        sessions[session_id] = model.start_chat(history=[])
    return sessions[session_id]

# ─── REST: Transcrição de áudio ───────────────────────────────────────────────
@app.post("/api/transcribe")
async def transcribe(file: UploadFile = File(...)):
    with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name
    result = whisper_model.transcribe(tmp_path, language="pt")
    os.unlink(tmp_path)
    return {"text": result["text"].strip()}

# ─── REST: Síntese de voz ─────────────────────────────────────────────────────
@app.post("/api/speak")
async def speak(body: dict):
    text = body.get("text", "")
    voice = body.get("voice", "pt-BR-AntonioNeural")  # voz masculina BR

    async def generate():
        communicate = edge_tts.Communicate(text, voice)
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                yield chunk["data"]

    return StreamingResponse(generate(), media_type="audio/mpeg")

# ─── WebSocket: Chat em tempo real ───────────────────────────────────────────
@app.websocket("/ws/{session_id}")
async def websocket_chat(ws: WebSocket, session_id: str):
    await ws.accept()
    chat = get_session(session_id)
    try:
        while True:
            data = await ws.receive_json()
            message = data.get("message", "")
            is_voice = data.get("voice", False)

            # Streaming da resposta do Gemini
            full_response = ""
            response = await asyncio.to_thread(
                chat.send_message, message, stream=True
            )
            for chunk in response:
                if chunk.text:
                    full_response += chunk.text
                    await ws.send_json({"type": "chunk", "text": chunk.text})

            await ws.send_json({"type": "done", "full": full_response})

    except WebSocketDisconnect:
        pass

# ─── REST: Status ─────────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    return {"status": "online", "model": "gemini-1.5-flash"}

# ─── Futuras rotas (Fase 2 e 3) ──────────────────────────────────────────────
# @app.post("/api/whatsapp/send")   → Fase 2
# @app.post("/api/lights/toggle")   → Fase 3
# @app.post("/api/pc/command")      → Fase 3
