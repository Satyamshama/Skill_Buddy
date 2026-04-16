import { FormEvent, useState } from "react";
import { Navigate } from "react-router-dom";
import { BrainCircuit, Loader2, Lock, Mail, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "login" | "signup";

const AuthPage = () => {
  const { user, login, signup, loginWithGoogle } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "signup") {
        await signup(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to authenticate.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitGoogle = async () => {
    setError("");
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to authenticate with Google.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(181,136,99,0.28),_transparent_38%),radial-gradient(circle_at_bottom,_rgba(16,35,42,0.2),_transparent_34%)] flex items-center justify-center p-6">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-6">
        <Card className="hidden lg:flex p-10 flex-col justify-between bg-[linear-gradient(145deg,#10232A,#3D4D55)] text-[#D3C3B9] border-0 shadow-2xl">
          <div>
            <div className="h-12 w-12 rounded-xl bg-[#B58863]/20 border border-[#D3C3B9]/30 flex items-center justify-center">
              <BrainCircuit className="h-7 w-7 text-[#D3C3B9]" />
            </div>
            <h1 className="mt-6 text-4xl font-bold leading-tight font-['Space_Grotesk']">
              Skill Buddy for Field Workers
            </h1>
            <p className="mt-4 text-[#D3C3B9] text-lg">
              Get reliable workflow guides, safer execution steps, and on-demand AI help in one place.
            </p>
          </div>
          <div className="text-sm text-[#A79E9C]">
            Trusted flow: Sign in → Pick workflow → Follow step checklist → Save session history.
          </div>
        </Card>

        <Card className="p-8 border-border/70 shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold font-['Space_Grotesk']">
                {mode === "login" ? "Welcome back" : "Create account"}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {mode === "login"
                  ? "Sign in to continue your worker guides."
                  : "Create your Skill Buddy account in seconds."}
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <User className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                  <Input
                    id="name"
                    className="pl-9"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  className="pl-9"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  className="pl-9"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
            </div>

            {error && (
              <p className="text-sm rounded-lg bg-red-50 border border-red-200 text-red-700 p-2">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "login" ? "Log In" : "Sign Up"}
            </Button>

            <Button type="button" variant="outline" className="w-full" disabled={submitting} onClick={submitGoogle}>
              Continue with Google
            </Button>
          </form>

          <button
            type="button"
            className="mt-4 text-sm text-primary underline-offset-4 hover:underline"
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
          >
            {mode === "login" ? "New user? Create an account" : "Already have an account? Log in"}
          </button>
        </Card>
      </div>
    </div>
  );
};

export default AuthPage;
