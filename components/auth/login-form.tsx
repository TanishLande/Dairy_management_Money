"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Milk, Lock, Mail, Loader2, AlertCircle, Eye, EyeOff, Sparkles, KeyRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { loginAction } from "@/server/actions/auth"
import { useLanguage } from "@/components/language-provider"
import { LanguageSwitcher } from "@/components/language-switcher"
import { toast } from "sonner"

export function LoginForm() {
  const router = useRouter()
  const { t } = useLanguage()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!email.trim() || !password) {
      setErrorMessage(t("enterEmailPassword"))
      return
    }

    setLoading(true)
    try {
      const res = await loginAction({ email: email.trim(), password })
      if (!res.ok) {
        setErrorMessage(res.error)
        return
      }

      toast.success(t("welcomeBack"))
      router.push("/")
      router.refresh()
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "An unexpected error occurred"
      )
    } finally {
      setLoading(false)
    }
  }

  const handleFillCredentials = (fillEmail: string, fillPass: string) => {
    setEmail(fillEmail)
    setPassword(fillPass)
    setErrorMessage(null)
    toast.info(`Filled credentials for ${fillEmail}`)
  }

  return (
    <Card className="w-full max-w-md shadow-lg border-primary/20 relative">
      {/* Language Switcher in top right of login card */}
      <div className="absolute right-4 top-4 z-10">
        <LanguageSwitcher />
      </div>

      <CardHeader className="space-y-2 text-center pb-6 pt-8">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md mb-2">
          <Milk className="size-8" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">
          {t("signInTo")}
        </CardTitle>
        <CardDescription className="text-xs">
          {t("appDescription")}
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {errorMessage && (
            <Alert variant="destructive" className="py-2.5 text-xs">
              <AlertCircle className="size-4 shrink-0" />
              <AlertDescription className="ml-2">{errorMessage}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-semibold">
              {t("ownerEmail")}
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="admin@dairybook.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="pl-9 text-xs h-10"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs font-semibold">
              {t("password")}
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="pl-9 pr-10 text-xs h-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-4 pt-2">
          <Button
            type="submit"
            disabled={loading}
            className="w-full font-semibold h-10 shadow-xs cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                <span>{t("signingIn")}</span>
              </>
            ) : (
              <span>{t("signIn")}</span>
            )}
          </Button>

          {/* Testing / Demo Credentials Box */}
          <div className="w-full rounded-lg border border-primary/20 bg-muted/40 p-3.5 text-xs space-y-2.5">
            <div className="flex items-center gap-1.5 font-semibold text-primary">
              <Sparkles className="size-3.5 text-primary" />
              <span>{t("demoCredentialsTitle")}</span>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {t("demoCredentialsDesc")}
            </p>

            <div className="grid grid-cols-1 gap-1.5 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleFillCredentials("admin@dairybook.com", "admin123")}
                className="w-full justify-start text-[11px] h-8 font-medium cursor-pointer border-dashed hover:bg-primary/5 hover:border-primary/40"
              >
                <KeyRound className="size-3.5 mr-1.5 text-primary shrink-0" />
                <span className="truncate"><strong>admin@dairybook.com</strong> (Pass: admin123)</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleFillCredentials("tanish@gmail.com", "tanish@123")}
                className="w-full justify-start text-[11px] h-8 font-medium cursor-pointer border-dashed hover:bg-primary/5 hover:border-primary/40"
              >
                <KeyRound className="size-3.5 mr-1.5 text-primary shrink-0" />
                <span className="truncate"><strong>tanish@gmail.com</strong> (Pass: tanish@123)</span>
              </Button>
            </div>
          </div>

          <p className="text-[11px] text-center text-muted-foreground">
            {t("securedFooter")}
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
