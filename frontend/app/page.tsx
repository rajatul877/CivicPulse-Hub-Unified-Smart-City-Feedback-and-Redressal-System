"use client"

import { Button } from "@/components/ui/button"
import { ArrowRight, CheckCircle2, Users, BarChart3, Shield } from 'lucide-react'
import Link from "next/link"
import Head from "next/head"

export default function Home() {
  return (
    <>
    <Head>
      <title>CivicPlus HUB — Home</title>
    </Head>
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Navigation */}
      <nav className="flex items-center justify-between px-6 py-4 bg-white shadow-sm">
        <div className="text-2xl font-bold text-indigo-600">CivicPulse Hub</div>
        <div className="flex gap-4">
          <Link href="/analytics">
            <Button variant="ghost">Analytics</Button>
          </Link>
          <Link href="/login">
            <Button variant="ghost">Login</Button>
          </Link>
          <Link href="/register">
            <Button className="bg-indigo-600 hover:bg-indigo-700">Sign Up</Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">Smart City Feedback & Redressal System</h1>
          <p className="text-xl text-gray-600 mb-8">
            Report issues, track resolutions, and improve your city in real-time
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/register">
              <Button size="lg" className="bg-indigo-600 hover:bg-indigo-700">
                Get Started <ArrowRight className="ml-2" />
              </Button>
            </Link>
            <Link href="/analytics">
              <Button size="lg" variant="outline">
                View Analytics
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
          <Link href="/register?role=citizen">
            <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg hover:scale-105 transition-all cursor-pointer">
              <Users className="w-8 h-8 text-indigo-600 mb-4" />
              <h3 className="font-semibold mb-2">For Citizens</h3>
              <p className="text-gray-600 text-sm">Report issues with photos and track status</p>
            </div>
          </Link>
          <Link href="/register?role=admin">
            <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg hover:scale-105 transition-all cursor-pointer">
              <Shield className="w-8 h-8 text-indigo-600 mb-4" />
              <h3 className="font-semibold mb-2">For Admins</h3>
              <p className="text-gray-600 text-sm">Manage complaints and assign departments</p>
            </div>
          </Link>
          <Link href="/register?role=officer">
            <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg hover:scale-105 transition-all cursor-pointer">
              <CheckCircle2 className="w-8 h-8 text-indigo-600 mb-4" />
              <h3 className="font-semibold mb-2">For Officers</h3>
              <p className="text-gray-600 text-sm">Resolve issues and track SLA deadlines</p>
            </div>
          </Link>
          <Link href="/analytics">
            <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg hover:scale-105 transition-all cursor-pointer">
              <BarChart3 className="w-8 h-8 text-indigo-600 mb-4" />
              <h3 className="font-semibold mb-2">Analytics</h3>
              <p className="text-gray-600 text-sm">Monitor city improvement metrics</p>
            </div>
          </Link>
        </div>
      </section>
    </div>
    </>
  )
}
