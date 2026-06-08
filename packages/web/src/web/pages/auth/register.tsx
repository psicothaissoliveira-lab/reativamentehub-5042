import { useState } from "react";
import { Link, useLocation } from "wouter";
import { authClient, captureToken } from "../../lib/auth";
import { Brain, Eye, EyeOff, ArrowRight } from "lucide-react";

export default function RegisterPage() {
  const [, navigate] = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await authClient.signUp.email(
      { name, email, password },
      { onSuccess: captureToken }
    );
    if (result.error) {
      setError(result.error.message ?? "Erro ao criar conta.");
      setLoading(false);
    } else {
      navigate("/dashboard");
    }
  };

  return (
    <div className="min-h-screen bg-background neural-bg flex items-center justify-center p-8">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-brand to-lilac-brand flex items-center justify-center">
            <Brain className="w-5 h-5 text-black" />
          </div>
          <div>
            <p className="font-bold text-foreground">ReativaMente Hub</p>
            <p className="text-xs text-muted-foreground">Plataforma Clínica</p>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-foreground mb-1">Criar sua conta</h1>
        <p className="text-muted-foreground text-sm mb-8">Comece gratuitamente, sem cartão</p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
              Nome completo
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dra. Maria Silva"
              required
              className="w-full bg-surface-2 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-rose-brand transition-colors"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
              Email profissional
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dra.maria@clinica.com"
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
                placeholder="Mínimo 8 caracteres"
                required
                minLength={8}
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
              <>Criar conta <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Já tem conta?{" "}
          <Link href="/auth/login">
            <span className="text-rose-brand hover:text-rose-brand/80 font-semibold cursor-pointer transition-colors">
              Entrar
            </span>
          </Link>
        </p>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Ao criar uma conta, você concorda com nossos Termos de Uso e Política de Privacidade.
        </p>
      </div>
    </div>
  );
}
