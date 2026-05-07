import { useState, useRef, useEffect } from "react";

const MODEL = "claude-opus-4-5";

async function callClaude(messages, onChunk) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1000,
      stream: true,
      messages,
    }),
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value);
    const lines = chunk.split("\n");
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.type === "content_block_delta" && data.delta?.text) {
            fullText += data.delta.text;
            onChunk(fullText);
          }
        } catch {}
      }
    }
  }
  return fullText;
}

function TypingDots() {
  return (
    <div style={{ display: "flex", gap: 5, alignItems: "center", padding: "12px 0" }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: "#c9a96e",
            animation: "pulse 1.4s ease-in-out infinite",
            animationDelay: `${i * 0.2}s`,
          }}
        />
      ))}
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
        marginBottom: 20,
        animation: "slideUp 0.3s ease-out",
      }}
    >
      {!isUser && (
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #c9a96e, #8b6914)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginRight: 12,
            flexShrink: 0,
            fontSize: 14,
            fontWeight: 700,
            color: "#1a1208",
            fontFamily: "'Cormorant Garamond', serif",
            boxShadow: "0 0 20px rgba(201,169,110,0.3)",
          }}
        >
          O
        </div>
      )}
      <div
        style={{
          maxWidth: "72%",
          padding: "14px 18px",
          borderRadius: isUser ? "20px 4px 20px 20px" : "4px 20px 20px 20px",
          background: isUser
            ? "linear-gradient(135deg, #c9a96e22, #c9a96e11)"
            : "rgba(255,255,255,0.04)",
          border: isUser
            ? "1px solid rgba(201,169,110,0.4)"
            : "1px solid rgba(255,255,255,0.07)",
          color: isUser ? "#e8d5a8" : "#d4c9b5",
          fontSize: 15,
          lineHeight: 1.7,
          fontFamily: "'Lora', serif",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          backdropFilter: "blur(10px)",
        }}
      >
        {msg.content || <TypingDots />}
      </div>
      {isUser && (
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: "rgba(201,169,110,0.15)",
            border: "1px solid rgba(201,169,110,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginLeft: 12,
            flexShrink: 0,
            fontSize: 14,
            color: "#c9a96e",
          }}
        >
          ✦
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setError("");
    setInput("");

    const userMsg = { role: "user", content: text };
    const updatedMessages = [...messages, userMsg];
    setMessages([...updatedMessages, { role: "assistant", content: "" }]);
    setLoading(true);

    try {
      const apiMessages = updatedMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      await callClaude(apiMessages, (chunk) => {
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: "assistant", content: chunk };
          return copy;
        });
      });
    } catch (e) {
      setError("Something went wrong. Please try again.");
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;600;700&family=Lora:ital,wght@0,400;0,500;1,400&family=Josefin+Sans:wght@300;400&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #0d0a05;
          min-height: 100vh;
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.3; transform: scale(0.85); }
          50% { opacity: 1; transform: scale(1); }
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }

        @keyframes floatOrb {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -20px) scale(1.05); }
          66% { transform: translate(-20px, 15px) scale(0.97); }
        }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(201,169,110,0.2); border-radius: 2px; }

        textarea {
          resize: none;
          border: none;
          outline: none;
          background: transparent;
          font-family: 'Lora', serif;
          font-size: 15px;
          color: #e8d5a8;
          width: 100%;
          line-height: 1.6;
          min-height: 24px;
          max-height: 160px;
          overflow-y: auto;
        }

        textarea::placeholder { color: rgba(201,169,110,0.3); }

        button {
          cursor: pointer;
          border: none;
          outline: none;
          transition: all 0.2s ease;
        }
      `}</style>

      <div
        style={{
          minHeight: "100vh",
          background: "#0d0a05",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Ambient orbs */}
        <div style={{
          position: "fixed", top: "10%", left: "15%",
          width: 400, height: 400, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(201,169,110,0.06) 0%, transparent 70%)",
          animation: "floatOrb 15s ease-in-out infinite",
          pointerEvents: "none",
        }} />
        <div style={{
          position: "fixed", bottom: "20%", right: "10%",
          width: 300, height: 300, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(139,105,20,0.08) 0%, transparent 70%)",
          animation: "floatOrb 20s ease-in-out infinite reverse",
          pointerEvents: "none",
        }} />

        {/* Header */}
        <div
          style={{
            width: "100%",
            maxWidth: 780,
            padding: "28px 24px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid rgba(201,169,110,0.1)",
          }}
        >
          <div>
            <div style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 26,
              fontWeight: 700,
              color: "#e8d5a8",
              letterSpacing: "0.02em",
              background: "linear-gradient(90deg, #e8d5a8, #c9a96e, #e8d5a8)",
              backgroundSize: "200%",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              animation: "shimmer 4s linear infinite",
            }}>
              Opus 4
            </div>
            <div style={{
              fontFamily: "'Josefin Sans', sans-serif",
              fontSize: 11,
              color: "rgba(201,169,110,0.4)",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              marginTop: 2,
            }}>
              claude · anthropic
            </div>
          </div>

          {messages.length > 0 && (
            <button
              onClick={() => setMessages([])}
              style={{
                background: "rgba(201,169,110,0.08)",
                border: "1px solid rgba(201,169,110,0.2)",
                borderRadius: 8,
                color: "rgba(201,169,110,0.6)",
                padding: "6px 14px",
                fontFamily: "'Josefin Sans', sans-serif",
                fontSize: 12,
                letterSpacing: "0.1em",
              }}
            >
              NEW CHAT
            </button>
          )}
        </div>

        {/* Messages */}
        <div
          style={{
            flex: 1,
            width: "100%",
            maxWidth: 780,
            padding: "24px",
            overflowY: "auto",
            minHeight: 0,
          }}
        >
          {messages.length === 0 ? (
            <div style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "40vh",
              textAlign: "center",
              gap: 16,
            }}>
              <div style={{
                width: 70,
                height: 70,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #c9a96e22, #8b691422)",
                border: "1px solid rgba(201,169,110,0.25)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 28,
                marginBottom: 8,
                boxShadow: "0 0 40px rgba(201,169,110,0.15)",
              }}>
                ✦
              </div>
              <div style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontSize: 32,
                fontWeight: 600,
                color: "#e8d5a8",
                letterSpacing: "0.02em",
              }}>
                How may I assist you?
              </div>
              <div style={{
                fontFamily: "'Lora', serif",
                fontSize: 15,
                color: "rgba(201,169,110,0.4)",
                maxWidth: 360,
                lineHeight: 1.7,
              }}>
                Powered by Claude Opus 4 — Anthropic's most intelligent model.
              </div>
            </div>
          ) : (
            messages.map((msg, i) => <Message key={i} msg={msg} />)
          )}
          {error && (
            <div style={{
              textAlign: "center",
              color: "#e07070",
              fontSize: 13,
              fontFamily: "'Josefin Sans', sans-serif",
              padding: "8px 0",
            }}>
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div
          style={{
            width: "100%",
            maxWidth: 780,
            padding: "16px 24px 28px",
          }}
        >
          <div
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(201,169,110,0.2)",
              borderRadius: 16,
              padding: "14px 16px",
              display: "flex",
              alignItems: "flex-end",
              gap: 12,
              backdropFilter: "blur(20px)",
              boxShadow: "0 0 30px rgba(0,0,0,0.3), inset 0 1px 0 rgba(201,169,110,0.05)",
              transition: "border-color 0.2s",
            }}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKey}
              placeholder="Ask anything..."
              rows={1}
              disabled={loading}
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: input.trim() && !loading
                  ? "linear-gradient(135deg, #c9a96e, #8b6914)"
                  : "rgba(201,169,110,0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                opacity: input.trim() && !loading ? 1 : 0.5,
                boxShadow: input.trim() && !loading ? "0 0 20px rgba(201,169,110,0.3)" : "none",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M22 2L11 13" stroke={input.trim() && !loading ? "#1a1208" : "#c9a96e"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke={input.trim() && !loading ? "#1a1208" : "#c9a96e"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
          <div style={{
            textAlign: "center",
            marginTop: 10,
            fontFamily: "'Josefin Sans', sans-serif",
            fontSize: 11,
            color: "rgba(201,169,110,0.2)",
            letterSpacing: "0.1em",
          }}>
            PRESS ENTER TO SEND · SHIFT+ENTER FOR NEW LINE
          </div>
        </div>
      </div>
    </>
  );
}
