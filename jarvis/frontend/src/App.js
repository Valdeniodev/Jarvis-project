import React, { useState, useRef, useEffect } from 'react';
import { useJarvis } from './hooks/useJarvis';
import './App.css';

// ─── Ícones SVG inline ────────────────────────────────────────────────────────
const MicIcon = ({ active }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
    <line x1="12" y1="19" x2="12" y2="23"/>
    <line x1="8" y1="23" x2="16" y2="23"/>
  </svg>
);

const SendIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/>
    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6M14 11v6"/>
  </svg>
);

// ─── Status label ─────────────────────────────────────────────────────────────
const STATUS_LABEL = {
  idle      : 'Pronto',
  thinking  : 'Pensando...',
  speaking  : 'Falando...',
  listening : 'Ouvindo...',
  error     : 'Erro de conexão',
};

// ─── Orb animado central ──────────────────────────────────────────────────────
function JarvisOrb({ status }) {
  return (
    <div className={`orb-wrap ${status}`}>
      <div className="orb-ring r3" />
      <div className="orb-ring r2" />
      <div className="orb-ring r1" />
      <div className="orb-core">
        <span className="orb-letter">J</span>
      </div>
    </div>
  );
}

// ─── Bolha de mensagem ────────────────────────────────────────────────────────
function MessageBubble({ msg }) {
  return (
    <div className={`bubble-wrap ${msg.role}`}>
      {msg.role === 'jarvis' && <div className="bubble-avatar">J</div>}
      <div className={`bubble ${msg.role} ${msg.streaming ? 'streaming' : ''}`}>
        <p>{msg.text}</p>
        {msg.streaming && <span className="cursor" />}
      </div>
      {msg.role === 'user' && <div className="bubble-avatar user-av">U</div>}
    </div>
  );
}

// ─── App principal ────────────────────────────────────────────────────────────
export default function App() {
  const { messages, status, connected, sendMessage, startListening, stopListening, clearMessages } = useJarvis();
  const [input,      setInput]      = useState('');
  const [recording,  setRecording]  = useState(false);
  const logRef = useRef(null);

  // Auto-scroll
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput('');
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const toggleMic = () => {
    if (recording) { stopListening(); setRecording(false); }
    else           { startListening(); setRecording(true); }
  };

  return (
    <div className="app">
      {/* Background fx */}
      <div className="bg-grid" />
      <div className="bg-glow" />

      {/* Header */}
      <header className="header">
        <div className="header-left">
          <span className="header-logo">◈</span>
          <div>
            <h1 className="header-title">JARVIS</h1>
            <p className="header-sub">Personal AI Assistant</p>
          </div>
        </div>
        <div className="header-right">
          <div className={`conn-dot ${connected ? 'on' : 'off'}`} />
          <span className="conn-label">{connected ? 'Online' : 'Conectando...'}</span>
          <button className="icon-btn" onClick={clearMessages} title="Limpar conversa">
            <TrashIcon />
          </button>
        </div>
      </header>

      {/* Main area */}
      <main className="main">
        {/* Orb quando não há mensagens */}
        {messages.length === 0 && (
          <div className="empty-state">
            <JarvisOrb status={status} />
            <p className="empty-label">Como posso ajudar?</p>
            <div className="suggestions">
              {['Qual a previsão do tempo?', 'Me conte uma curiosidade', 'O que você consegue fazer?'].map(s => (
                <button key={s} className="suggestion-chip" onClick={() => sendMessage(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}

        {/* Log de mensagens */}
        {messages.length > 0 && (
          <div className="messages" ref={logRef}>
            {messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
          </div>
        )}
      </main>

      {/* Status bar */}
      <div className="status-bar">
        <div className={`status-indicator ${status}`} />
        <span className="status-text">{STATUS_LABEL[status] || 'Pronto'}</span>
      </div>

      {/* Input */}
      <footer className="footer">
        <div className="input-wrap">
          <textarea
            className="input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Digite uma mensagem ou use o microfone..."
            rows={1}
          />
          <button
            className={`mic-btn ${recording ? 'active' : ''}`}
            onClick={toggleMic}
            title={recording ? 'Parar gravação' : 'Gravar voz'}
          >
            <MicIcon active={recording} />
            {recording && <span className="mic-pulse" />}
          </button>
          <button className="send-btn" onClick={handleSend} disabled={!input.trim()}>
            <SendIcon />
          </button>
        </div>
      </footer>
    </div>
  );
}
