import { useState } from "react";
import { Link, useLocation } from "wouter";
import { authClient, captureToken } from "../../lib/auth";
import { Brain, Eye, EyeOff, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await authClient.signIn.email(
      { email, password },
      { onSuccess: captureToken }
    );
    if (result.error) {
      setError("Email ou senha incorretos.");
      setLoading(false);
    } else {
      navigate("/dashboard");
    }
  };

  return (
    <div className="min-h-screen bg-background neural-bg flex">
      {/* Left - decorative */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-rose-brand/5 via-transparent to-lilac-brand/5" />
        <div className="relative z-10 max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-brand to-lilac-brand flex items-center justify-center mb-8">
            <Brain className="w-8 h-8 text-black" />
          </div>
          <h2 className="text-4xl font-bold text-foreground mb-4 leading-tight">
            Inteligência clínica que<br />
            <span className="gradient-text">transforma vidas</span>
          </h2>
          <p className="text-muted-foreground text-lg leading-relaxed">
            Plataforma premium de neuropsicologia com IA para reorganização neurocognitiva e regulação neuroemocional.
          </p>
          <div className="mt-10 space-y-4">
            {[
              "IA analisa e gera planos terapêuticos completos",
              "Prontuário inteligente com evolução automatizada",
              "Videochamada integrada sem custo adicional",
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-rose-brand/20 flex items-center justify-center flex-shrink-0">
                  <div className="w-2 h-2 rounded-full bg-rose-brand" />
                </div>
                <p className="text-sm text-muted-foreground">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right - form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-brand to-lilac-brand flex items-center justify-center">
              <Brain className="w-5 h-5 text-black" />
            </div>
            <div>
              <p className="font-bold text-foreground">ReativaMente Hub</p>
              <p className="text-xs text-muted-foreground">Plataforma Clínica</p>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-foreground mb-1">Bem-vinda de volta</h1>
          <p className="text-muted-foreground text-sm mb-8">Acesse sua plataforma clínica</p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sua@email.com"
                required
                className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                Senha
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 pr-10 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-rose-brand text-black font-semibold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-rose-brand/90 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : (
                <>Entrar <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Não tem conta?{" "}
            <Link href="/auth/register">
              <span className="text-rose-brand hover:text-rose-brand/80 font-semibold cursor-pointer transition-colors">
                Criar conta
              </span>
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
