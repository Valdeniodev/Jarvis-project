# ⚡ Jarvis — Personal AI Assistant

Interface web do Jarvis com voz bidirecional, chat em tempo real e integração com Gemini.

---

## Estrutura

```
jarvis/
├── backend/
│   ├── main.py           ← FastAPI + Gemini + Whisper + Edge-TTS
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.js        ← UI principal
│   │   ├── App.css       ← Estética sci-fi
│   │   └── hooks/useJarvis.js  ← Lógica de chat + voz
│   └── package.json
├── netlify.toml          ← Config deploy Netlify
└── README.md
```

---

## 🚀 Deploy — Passo a passo

### 1. Backend no Render (grátis)

1. Crie uma conta em [render.com](https://render.com)
2. New → **Web Service** → conecte seu GitHub
3. Selecione a pasta `backend/`
4. Configure:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Em **Environment Variables**, adicione:
   - `GEMINI_API_KEY` = sua chave da API do Gemini
6. Clique em **Deploy**
7. Copie a URL gerada (ex: `https://jarvis-backend.onrender.com`)

---

### 2. Frontend no Netlify (grátis)

1. Crie conta em [netlify.com](https://netlify.com)
2. **Add new site** → conecte seu GitHub
3. Configure:
   - **Base directory:** `frontend`
   - **Build command:** `npm run build`
   - **Publish directory:** `frontend/build`
4. Em **Environment variables**, adicione:
   - `REACT_APP_BACKEND_URL` = URL do Render (passo anterior)
5. Clique em **Deploy site**

---

## 💻 Rodar localmente

### Backend
```bash
cd backend
pip install -r requirements.txt
GEMINI_API_KEY=sua_chave uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
cp .env.example .env
# Edite .env e coloque: REACT_APP_BACKEND_URL=http://localhost:8000
npm install
npm start
```

---

## 🗺️ Roadmap

- [x] **Fase 1** — Chat com Gemini + voz bidirecional (Whisper + Edge-TTS)
- [ ] **Fase 2** — Envio de mensagens e áudios no WhatsApp Web
- [ ] **Fase 3** — Controle de luzes (Tuya / Philips Hue)
- [ ] **Fase 4** — Multi-usuário + autenticação + painel SaaS

---

## 🔑 Obtendo a API Key do Gemini

1. Acesse [aistudio.google.com](https://aistudio.google.com)
2. Clique em **Get API Key**
3. Crie uma chave gratuita
4. Cole como variável de ambiente `GEMINI_API_KEY`
