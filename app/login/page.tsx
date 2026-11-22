import { LoginForm } from "@/components/auth/login-form"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Owner Login — DairyBook",
  description: "Secure login for the single dairy owner",
}

export default function LoginPage() {
  return (
    <div className="w-full flex items-center justify-center min-h-[85vh] py-8">
      <LoginForm />
    </div>
  )
}
