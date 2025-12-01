"use client"

import type React from "react"

import { useState } from "react"
import { toast } from '@/hooks/use-toast'
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "CITIZEN",
    phone: "",
    address: "",
  })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [otp, setOtp] = useState("")
  const [info, setInfo] = useState("")
  const router = useRouter()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)
    const processing = toast({ title: 'Creating account', description: 'Submitting registration...' })
    try {
      await submitRegistration(otp, processing)
    } finally {
      setLoading(false)
    }
  }

  const submitRegistration = async (otpToSend?: string, processingToast?: any) => {
    setError("")
    setLoading(true)
    try {
      console.log("[v0] Submitting registration for:", formData.email)

      const backendUrl = "http://localhost:8080/api/auth/register"

      const body = { ...formData, otp: otpToSend }

      const response = await fetch(backendUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
        credentials: "include",
      })

      if (!response.ok) {
        const data = await response.json()
        console.log("[v0] Error response:", data)
        processingToast?.update({ title: 'Registration failed', description: data.message || 'Registration failed', variant: 'destructive' })
        setError(data.message || "Registration failed: " + response.statusText)
        return
      }

      const data = await response.json()
      console.log("[v0] Registration successful:", data)

      processingToast?.update({ title: 'Account created', description: `Welcome ${data.fullName || formData.fullName || formData.email.split('@')[0]}` })

      localStorage.setItem("token", data.token)
      localStorage.setItem("role", data.role)
      localStorage.setItem("userId", data.userId)

      if (data.role === "CITIZEN") router.push("/citizen")
      else if (data.role === "ADMIN") router.push("/admin")
      else if (data.role === "OFFICER") router.push("/officer")
    } catch (err) {
      console.error("[v0] Registration error:", err)
      processingToast?.update({ title: 'Registration error', description: (err instanceof Error ? err.message : String(err)), variant: 'destructive' })
      setError(
        "❌ Unable to connect to backend at http://localhost:8080\n\n" +
        "Make sure to:\n" +
        "1. Start MySQL: mysql -u root -p\n" +
        "2. Import schema: mysql -u civicpulse_user -p civicpulse_db < backend/database-schema.sql\n" +
        "3. Run backend: cd backend && mvn spring-boot:run\n" +
        "4. Keep backend terminal open\n\n" +
        "Error: " + (err instanceof Error ? err.message : String(err))
      )
    } finally {
      setLoading(false)
    }
  }

  const handleRequestOtp = async () => {
    setInfo("")
    setError("")
    if (!formData.email) {
      setError("Please enter an email to request OTP")
      return
    }
    const t = toast({ title: 'Requesting OTP', description: 'Please wait...' })
    try {
      const res = await fetch("http://localhost:8080/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
      })
      if (!res.ok) {
        const body = await res.json()
        t.update({ title: 'OTP request failed', description: body.message || 'Failed to request OTP', variant: 'destructive' })
        setError(body.message || "Failed to request OTP")
        return
      }
      const data = await res.json()
      // Backend no longer returns the OTP for safety. Show informational message.
      t.update({ title: 'OTP requested', description: data.message || 'OTP requested — check your email or server logs (demo).' })
      setInfo(data.message || "OTP requested — check your email or server logs (demo).")
    } catch (err) {
      console.error("OTP request error", err)
      t.update({ title: 'OTP error', description: (err instanceof Error ? err.message : String(err)), variant: 'destructive' })
      setError("Unable to request OTP: " + (err instanceof Error ? err.message : String(err)))
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Link href="/" className="absolute top-6 left-6">
        <Button variant="ghost" size="sm">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
        </Button>
      </Link>

      <Card className="w-full max-w-md p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Account</h1>
        <p className="text-gray-600 mb-6">Join CivicPulse Hub</p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6 text-sm">{error}</div>
        )}

        {info && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded mb-4 text-sm">{info}</div>
        )}

        {/* Demo OTP display */}
        {otp && (
          <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded mb-4 text-sm">
            <strong>Demo OTP:</strong> {otp}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              placeholder="John Doe"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              placeholder="••••••••"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
            >
              <option value="CITIZEN">Citizen</option>
              <option value="ADMIN">Admin</option>
              <option value="OFFICER">Department Officer</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              placeholder="+1 (555) 000-0000"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              placeholder="123 Main St, City, State"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">OTP (optional)</label>
            <input
              type="text"
              name="otp"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              placeholder="Enter OTP if you received one"
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg font-medium"
          >
            {loading ? "Creating account..." : "Create Account"}
          </Button>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={handleRequestOtp}
              className="w-full bg-gray-200 hover:bg-gray-300 text-gray-900 py-2 rounded-lg font-medium"
            >
              Request Demo OTP & Auto-Submit
            </button>
          </div>
        </form>

        <p className="text-center text-gray-600 mt-4">
          Already have an account?{" "}
          <Link href="/login" className="text-indigo-600 hover:underline font-medium">
            Sign in
          </Link>
        </p>

        <div className="mt-6 p-3 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
          <p className="font-semibold mb-1">📋 Test Credentials:</p>
          <p>Admin: admin@civicpulse.com / admin123</p>
          <p>Citizen: citizen@civicpulse.com / citizen123</p>
          <p>Officer: officer@civicpulse.com / officer123</p>
        </div>
      </Card>
    </div>
  )
}
