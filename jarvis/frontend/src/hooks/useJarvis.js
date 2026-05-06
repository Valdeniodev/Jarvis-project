import { useState, useEffect, useRef, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';
const WS_URL      = BACKEND_URL.replace(/^http/, 'ws');

export function useJarvis() {
  const [messages,   setMessages]   = useState([]);
  const [status,     setStatus]     = useState('idle');    // idle | thinking | speaking | listening | error
  const [connected,  setConnected]  = useState(false);
  const [transcript, setTranscript] = useState('');

  const wsRef        = useRef(null);
  const sessionId    = useRef(uuidv4());
  const mediaRef     = useRef(null);
  const chunksRef    = useRef([]);
  const audioCtxRef  = useRef(null);

  // ─── WebSocket ─────────────────────────────────────────────────────────
  const connect = useCallback(() => {
    const ws = new WebSocket(`${WS_URL}/ws/${sessionId.current}`);

    ws.onopen  = () => setConnected(true);
    ws.onclose = () => { setConnected(false); setTimeout(connect, 3000); };
    ws.onerror = () => ws.close();

    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);

      if (data.type === 'chunk') {
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last && last.role === 'jarvis' && last.streaming) {
            return [...prev.slice(0, -1), { ...last, text: last.text + data.text }];
          }
          return [...prev, { id: uuidv4(), role: 'jarvis', text: data.text, streaming: true }];
        });
      }

      if (data.type === 'done') {
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last && last.streaming) {
            return [...prev.slice(0, -1), { ...last, streaming: false }];
          }
          return prev;
        });
        setStatus('idle');
        speakText(data.full);
      }
    };

    wsRef.current = ws;
  }, []);

  useEffect(() => { connect(); return () => wsRef.current?.close(); }, [connect]);

  // ─── Enviar mensagem texto ─────────────────────────────────────────────
  const sendMessage = useCallback((text) => {
    if (!text.trim() || !wsRef.current || wsRef.current.readyState !== 1) return;

    setMessages(prev => [...prev, { id: uuidv4(), role: 'user', text }]);
    setStatus('thinking');
    wsRef.current.send(JSON.stringify({ message: text, voice: false }));
  }, []);

  // ─── Síntese de voz (Edge-TTS via backend) ────────────────────────────
  const speakText = useCallback(async (text) => {
    if (!text) return;
    try {
      setStatus('speaking');
      const res = await fetch(`${BACKEND_URL}/api/speak`, {
        method : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body   : JSON.stringify({ text })
      });
      const blob = URL.createObjectURL(await res.blob());
      const audio = new Audio(blob);
      audio.onended = () => setStatus('idle');
      audio.play();
    } catch {
      setStatus('idle');
    }
  }, []);

  // ─── Gravação de voz → Whisper ────────────────────────────────────────
  const startListening = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      chunksRef.current = [];

      recorder.ondataavailable = e => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const form = new FormData();
        form.append('file', blob, 'audio.webm');

        setStatus('thinking');
        try {
          const res  = await fetch(`${BACKEND_URL}/api/transcribe`, { method: 'POST', body: form });
          const data = await res.json();
          if (data.text) {
            setTranscript(data.text);
            sendMessage(data.text);
          } else {
            setStatus('idle');
          }
        } catch {
          setStatus('error');
        }
      };

      recorder.start();
      mediaRef.current = recorder;
      setStatus('listening');
    } catch {
      setStatus('error');
    }
  }, [sendMessage]);

  const stopListening = useCallback(() => {
    if (mediaRef.current && mediaRef.current.state === 'recording') {
      mediaRef.current.stop();
    }
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    sessionId.current = uuidv4(); // nova sessão = histórico limpo no backend
    connect();
  }, [connect]);

  return {
    messages, status, connected, transcript,
    sendMessage, startListening, stopListening, clearMessages
  };
}
