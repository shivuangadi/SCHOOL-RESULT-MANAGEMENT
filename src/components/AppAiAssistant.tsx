import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  X,
  Send,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Trash2,
  Loader2,
  HelpCircle,
  MessageCircleQuestion,
} from 'lucide-react';
import {
  isSpeechSynthesisSupported,
  speakAssistantText,
  stopMarksSpeech,
} from '../utils/marksVoiceHelper';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

export interface AssistantAppContext {
  activeSection?: string;
  schoolName?: string;
  schoolMedium?: string;
  academicYear?: string;
  lang?: 'kn' | 'en';
}

interface AppAiAssistantProps {
  appContext: AssistantAppContext;
}

const QUICK_QUESTIONS_KN = [
  'ಅಂಕಗಳನ್ನು ಹೇಗೆ ನಮೂದಿಸುವುದು?',
  'TC ತಯಾರಿಸುವ ಮತ್ತು ಮುದ್ರಿಸುವ ವಿಧಾನ ತಿಳಿಸಿ',
  'SATS Excel ಅಪ್‌ಲೋಡ್ ಮಾಡುವುದು ಹೇಗೆ?',
  'ವಿದ್ಯಾರ್ಥಿ ಫೋಟೋ ಮತ್ತು ಅಂಕಪಟ್ಟಿ ಪ್ರಿಂಟ್ ಹೇಗೆ?',
  'ಜಾತಿ ಮತ್ತು ಜನ್ಮ ದಿನಾಂಕ ದೃಢೀಕರಣ ಪತ್ರ ಹೇಗೆ ಪಡೆಯುವುದು?',
];

const QUICK_QUESTIONS_EN = [
  'How do I enter FA and SA marks?',
  'How to create and print Transfer Certificate (TC)?',
  'How to upload SATS Excel student list?',
  'How to upload student photo & print Marks Card?',
  'How to generate Caste & DOB Certificate?',
];

const WELCOME_MSG_KN =
  'ನಮಸ್ಕಾರ! ನಾನು **ಶಾಲಾ ಫಲಿತಾಂಶ ನಿರ್ವಹಣಾ ವ್ಯವಸ್ಥೆ (SRMS) AI ಸಹಾಯಕ**.\n\nಈ ಅಪ್ಲಿಕೇಶನ್ ಬಳಸುವ ವಿಧಾನ, ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್, SATS Excel ಅಪ್‌ಲೋಡ್, 1–5 ಮತ್ತು 6–8 ಅಂಕ ನಮೂದು, TC, ಅಂಕಪಟ್ಟಿ, ಜಾತಿ/ಜನ್ಮ ದಿನಾಂಕ ಪತ್ರ ಅಥವಾ ಯಾವುದೇ ವರದಿಗಳ ಬಗ್ಗೆ ನಿಮ್ಮ ಸಂದೇಹಗಳನ್ನು ಕನ್ನಡದಲ್ಲಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಕೇಳಿ!';

const WELCOME_MSG_EN =
  'Hello! I am the **School Result Management System (SRMS) AI Assistant**.\n\nAsk me anything in English or Kannada about using this app — Student Database, SATS Excel upload, Marks Entry (Classes 1–8), Transfer Certificate (TC), Marks Cards, Caste & DOB Certificates, or CCE Reports!';

/** Safely renders plain text with **bold** highlights and line breaks without raw HTML injection */
const renderFormattedText = (text: string) => {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const segments = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={lineIdx} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {segments.map((seg, segIdx) => {
          if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
            return (
              <strong key={segIdx} className="font-black text-slate-950">
                {seg.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={segIdx}>{seg}</React.Fragment>;
        })}
      </p>
    );
  });
};

export const AppAiAssistant: React.FC<AppAiAssistantProps> = ({ appContext }) => {
  const isKn = appContext.lang !== 'en';
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: isKn ? WELCOME_MSG_KN : WELCOME_MSG_EN,
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<any>(null);

  const voiceOutputSupported = isSpeechSynthesisSupported();
  const voiceInputSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 120);
    } else {
      stopMarksSpeech();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        setIsListening(false);
      }
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      stopMarksSpeech();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          context: appContext,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };

      if (!res.ok || !data.reply) {
        throw new Error(
          data.error ||
            (isKn
              ? 'ಉತ್ತರ ಪಡೆಯುವಲ್ಲಿ ದೋಷ ಉಂಟಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
              : 'Could not get a response right now. Please try again.')
        );
      }

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
      };
      setMessages((prev) => [...prev, botMsg]);

      if (autoSpeak && voiceOutputSupported) {
        speakAssistantText(data.reply, isKn ? 'kn' : 'en');
      }
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : isKn
          ? 'ಸಂಪರ್ಕದಲ್ಲಿ ದೋಷ ಉಂಟಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
          : 'Connection error. Please try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: errMsg,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleVoiceInput = () => {
    if (!voiceInputSupported) return;

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec();
      rec.lang = isKn ? 'kn-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onstart = () => setIsListening(true);
      rec.onend = () => setIsListening(false);
      rec.onerror = () => setIsListening(false);
      rec.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || '';
        if (transcript.trim()) {
          setInput(transcript.trim());
          sendMessage(transcript.trim());
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleClearChat = () => {
    stopMarksSpeech();
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: isKn ? WELCOME_MSG_KN : WELCOME_MSG_EN,
      },
    ]);
  };

  const quickQuestions = isKn ? QUICK_QUESTIONS_KN : QUICK_QUESTIONS_EN;

  return (
    <div className="print:hidden">
      {/* Floating AI Assistant Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-gradient-to-r from-blue-900 via-indigo-800 to-blue-800 hover:from-blue-800 hover:to-indigo-700 text-white shadow-2xl shadow-blue-950/50 border-2 border-amber-300/80 transition transform hover:scale-105 cursor-pointer group"
          title={isKn ? 'AI ಸಹಾಯಕ — ಅಪ್ಲಿಕೇಶನ್ ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ' : 'AI Help Assistant — Ask anything about this app'}
        >
          <span className="relative flex items-center justify-center w-8 h-8 rounded-full bg-amber-400 text-slate-950 shadow-inner">
            <Sparkles className="w-4 h-4" />
          </span>
          <div className="text-left leading-tight">
            <div className="text-xs font-black tracking-wide">
              {isKn ? 'AI ಸಹಾಯಕ' : 'AI Assistant'}
            </div>
            <div className="text-[10px] text-amber-200 font-semibold">
              {isKn ? 'ಸಂದೇಹ ಕೇಳಿ • Help' : 'Ask anything'}
            </div>
          </div>
        </button>
      )}

      {/* AI Assistant Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 w-[calc(100vw-24px)] sm:w-[410px] h-[560px] max-h-[84vh] bg-white rounded-3xl shadow-2xl border-2 border-indigo-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-950 text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 border-b-2 border-amber-400">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/srms_logo.png"
                alt="SRMS"
                className="w-9 h-9 rounded-full bg-white p-0.5 border border-amber-300 shrink-0"
              />
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-black tracking-wide truncate flex items-center gap-1.5">
                  <span>{isKn ? 'SRMS AI ಸಹಾಯಕ' : 'SRMS AI Assistant'}</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                </h3>
                <p className="text-[10px] text-sky-200 font-semibold truncate">
                  {isKn
                    ? 'ಅಪ್ಲಿಕೇಶನ್ ಬಳಕೆ ಮಾರ್ಗದರ್ಶಿ • 24×7 ಸಹಾಯ'
                    : 'Complete App Guide & Instant Help'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {voiceOutputSupported && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !autoSpeak;
                    setAutoSpeak(next);
                    if (!next) stopMarksSpeech();
                  }}
                  className={`p-1.5 rounded-xl transition cursor-pointer ${
                    autoSpeak
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                  title={
                    autoSpeak
                      ? 'ಉತ್ತರ ಧ್ವನಿ ಓದುವಿಕೆ ಆನ್ (Auto Read ON)'
                      : 'ಉತ್ತರ ಧ್ವನಿ ಓದುವಿಕೆ ಆಫ್ (Auto Read OFF)'
                  }
                >
                  {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              )}

              <button
                type="button"
                onClick={handleClearChat}
                className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                title={isKn ? 'ಚಾಟ್ ಸ್ವಚ್ಛಗೊಳಿಸಿ (Clear)' : 'Clear conversation'}
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                title={isKn ? 'ಮುಚ್ಚಿ (Close)' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] shadow-xs space-y-1 ${
                      isUser
                        ? 'bg-blue-700 text-white rounded-br-sm font-semibold'
                        : msg.isError
                        ? 'bg-rose-50 text-rose-900 border border-rose-200 rounded-bl-sm'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                    }`}
                  >
                    {isUser ? <p className="leading-relaxed">{msg.text}</p> : renderFormattedText(msg.text)}
                  </div>

                  {/* Read-aloud button for assistant messages */}
                  {!isUser && !msg.isError && voiceOutputSupported && (
                    <button
                      type="button"
                      onClick={() => speakAssistantText(msg.text, isKn ? 'kn' : 'en')}
                      className="mt-1 ml-1 inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                      title="ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ / Listen"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>{isKn ? 'ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ' : 'Listen'}</span>
                    </button>
                  )}
                </div>
              );
            })}

            {/* Quick Starter Suggestions (shown when only welcome message is present) */}
            {messages.length === 1 && !isLoading && (
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-500 px-1">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{isKn ? 'ಸಾಮಾನ್ಯ ಪ್ರಶ್ನೆಗಳು (ಒತ್ತಿ ಕೇಳಿ):' : 'Quick Questions:'}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-left text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-900 border border-blue-200 hover:border-blue-400 transition cursor-pointer shadow-2xs"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-3 py-2 rounded-2xl w-fit">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                <span>{isKn ? 'ಉತ್ತರ ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...' : 'Thinking...'}</span>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-1.5 shrink-0"
          >
            {voiceInputSupported && (
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                disabled={isLoading}
                className={`p-2.5 rounded-xl transition cursor-pointer shrink-0 ${
                  isListening
                    ? 'bg-rose-600 text-white animate-pulse shadow-md'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
                title={isKn ? 'ಮಾತನಾಡಿ ಪ್ರಶ್ನೆ ಕೇಳಿ (Voice Ask)' : 'Ask by voice'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isListening
                  ? isKn
                    ? 'ಕೇಳಿಸಿಕೊಳ್ಳಲಾಗುತ್ತಿದೆ... ಮಾತನಾಡಿ'
                    : 'Listening... speak now'
                  : isKn
                  ? 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...'
                  : 'Ask any question about this app...'
              }
              disabled={isLoading}
              className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm bg-slate-100 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none text-slate-900 font-medium"
            />

            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white transition cursor-pointer shrink-0 shadow-xs"
              title={isKn ? 'ಕಳುಹಿಸಿ (Send)' : 'Send'}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Subtle Helper Footer */}
          <div className="px-3 py-1.5 bg-slate-100 border-t border-slate-200 text-[10px] font-semibold text-slate-500 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <MessageCircleQuestion className="w-3 h-3 text-blue-700" />
              <span>{isKn ? 'ಕನ್ನಡ ಮತ್ತು English ಎರಡರಲ್ಲೂ ಪ್ರಶ್ನೆ ಕೇಳಿ' : 'Supports Kannada & English'}</span>
            </span>
            <span className="font-mono text-slate-600">SRMS Help</span>
          </div>
        </div>
      )}
    </div>
  );
};
