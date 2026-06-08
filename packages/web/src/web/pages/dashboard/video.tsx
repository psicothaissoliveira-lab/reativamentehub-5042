import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { DashboardLayout } from "../../components/dashboard-layout";
import {
  Video, Copy, CheckCircle2, ExternalLink, Users, Clock, Loader2, AlertCircle
} from "lucide-react";

export default function VideoPage() {
  const [, navigate] = useLocation();
  const [roomName, setRoomName] = useState("");
  const [joined, setJoined] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const room = params.get("room") || "";
    if (room) {
      setRoomName(room);
    }
  }, []);

  function generateRoom() {
    const id = `reativamenteHub-${Math.random().toString(36).substring(2, 10)}`;
    setRoomName(id);
  }

  function copyLink() {
    const link = `https://meet.jit.si/${roomName}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function joinMeeting() {
    if (!roomName) return;
    setLoading(true);
    setJoined(true);
    setTimeout(() => setLoading(false), 1500);
  }

  return (
    <DashboardLayout
      title="Videochamada"
      subtitle="Atendimento online via Jitsi Meet"
    >
      {!joined ? (
        <div className="max-w-xl mx-auto mt-12 space-y-6">
          <div className="bg-surface-2 rounded-2xl border border-border p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-lilac-brand/10 flex items-center justify-center mx-auto">
              <Video className="w-8 h-8 text-lilac-brand" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Iniciar Sessão Online</h2>
              <p className="text-sm text-muted-foreground mt-2">
                Insira o código da sala ou gere um novo para sua consulta.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  value={roomName}
                  onChange={e => setRoomName(e.target.value)}
                  placeholder="Código da sala (ex: reativamenteHub-abc123)"
                  className="flex-1 px-4 py-3 bg-surface rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-lilac-brand/50"
                />
                <button
                  onClick={generateRoom}
                  className="px-3 py-3 rounded-xl border border-border text-xs text-muted-foreground hover:text-foreground hover:border-lilac-brand/40 transition-colors whitespace-nowrap"
                >
                  Gerar
                </button>
              </div>

              {roomName && (
                <div className="flex items-center gap-2 p-3 bg-surface rounded-xl border border-border">
                  <span className="text-xs text-muted-foreground flex-1 truncate">
                    https://meet.jit.si/{roomName}
                  </span>
                  <button onClick={copyLink} className="text-lilac-brand hover:text-lilac-brand/80 transition-colors">
                    {copied ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <a
                    href={`https://meet.jit.si/${roomName}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>

            <button
              onClick={joinMeeting}
              disabled={!roomName}
              className="w-full py-3 bg-lilac-brand text-white font-semibold rounded-xl hover:bg-lilac-brand/90 transition-colors disabled:opacity-40"
            >
              Entrar na Sala
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: Video, label: "Alta qualidade", desc: "Vídeo HD estável" },
              { icon: Users, label: "Multi-participante", desc: "Paciente + responsável" },
              { icon: Clock, label: "Sem limite", desc: "Sem restrição de tempo" },
            ].map(({ icon: Icon, label, desc }) => (
              <div key={label} className="bg-surface-2 rounded-xl border border-border p-4 text-center">
                <Icon className="w-5 h-5 text-lilac-brand mx-auto mb-2" />
                <p className="text-xs font-medium text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-sm text-foreground font-medium">Sala: {roomName}</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={copyLink} className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-border rounded-lg text-muted-foreground hover:text-foreground transition-colors">
                {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                Copiar link
              </button>
              <button
                onClick={() => { setJoined(false); setRoomName(""); }}
                className="px-3 py-1.5 text-xs bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors"
              >
                Encerrar
              </button>
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-border bg-surface-2" style={{ height: "calc(100vh - 220px)", minHeight: 500 }}>
            {loading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 z-10 bg-surface-2">
                <Loader2 className="w-8 h-8 animate-spin text-lilac-brand" />
                <p className="text-sm text-muted-foreground">Conectando à sala...</p>
              </div>
            )}
            <iframe
              ref={iframeRef}
              src={`https://meet.jit.si/${roomName}#config.prejoinPageEnabled=false&config.startWithAudioMuted=false&config.startWithVideoMuted=false&interfaceConfig.SHOW_JITSI_WATERMARK=false&interfaceConfig.TOOLBAR_BUTTONS=["microphone","camera","hangup","chat","tileview","fullscreen"]`}
              allow="camera; microphone; fullscreen; display-capture; autoplay"
              style={{ width: "100%", height: "100%", border: "none" }}
              onLoad={() => setLoading(false)}
            />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
