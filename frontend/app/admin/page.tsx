"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { LogOut, FileText, CheckCircle2, Clock, AlertCircle, TrendingUp } from 'lucide-react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AdminDashboard() {
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, resolved: 0, declined: 0 })
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("http://localhost:8080/api/admin/stats", {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        setStats(data)
      } catch (err) {
        console.log(" Error fetching stats:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  const handleLogout = () => {
    localStorage.clear()
    router.push("/")
  }

  const completionRate = stats.total > 0 
    ? Math.round(((stats.resolved) / stats.total) * 100)
    : 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header Navigation */}
      <nav className="bg-white/10 backdrop-blur-md shadow-lg sticky top-0 z-50 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-white">
              Admin Control Panel
            </h1>
            <p className="text-blue-200 text-sm mt-1">Manage complaints and assignments</p>
          </div>
          <Button variant="outline" onClick={handleLogout} className="border-red-400 text-red-300 hover:bg-red-950">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* KPI Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <Card className="p-6 bg-white/95 border-0 shadow-xl hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Total Reports</p>
                <p className="text-4xl font-bold text-gray-900 mt-2">{stats.total}</p>
              </div>
              <FileText className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6 bg-white/95 border-0 shadow-xl hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Pending Review</p>
                <p className="text-4xl font-bold text-orange-600 mt-2">{stats.pending}</p>
              </div>
              <AlertCircle className="w-12 h-12 text-orange-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6 bg-white/95 border-0 shadow-xl hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">In Progress</p>
                <p className="text-4xl font-bold text-amber-600 mt-2">{stats.inProgress}</p>
              </div>
              <Clock className="w-12 h-12 text-amber-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6 bg-white/95 border-0 shadow-xl hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Resolved</p>
                <p className="text-4xl font-bold text-green-600 mt-2">{stats.resolved}</p>
              </div>
              <CheckCircle2 className="w-12 h-12 text-green-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6 bg-white/95 border-0 shadow-xl hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Resolution Rate</p>
                <p className="text-4xl font-bold text-blue-600 mt-2">{completionRate}%</p>
              </div>
              <TrendingUp className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </Card>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link href="/admin/complaints" className="group">
            <Card className="p-8 bg-gradient-to-br from-white to-blue-50 border-0 shadow-xl hover:shadow-2xl transition-all cursor-pointer group-hover:scale-105">
              <FileText className="w-10 h-10 text-blue-600 mb-3" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">Manage Complaints</h3>
              <p className="text-sm text-gray-600 mb-4">Review, approve, and assign complaints</p>
              <div className="text-sm font-semibold text-blue-600">{stats.pending} pending approval</div>
            </Card>
          </Link>

          <Link href="/admin/complaints" className="group">
            <Card className="p-8 bg-gradient-to-br from-white to-green-50 border-0 shadow-xl hover:shadow-2xl transition-all cursor-pointer group-hover:scale-105">
              <CheckCircle2 className="w-10 h-10 text-green-600 mb-3" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">Assign Departments</h3>
              <p className="text-sm text-gray-600 mb-4">Route issues to appropriate departments</p>
              <div className="text-sm font-semibold text-green-600">Optimize workflow</div>
            </Card>
          </Link>

          <Link href="/admin/complaints" className="group">
            <Card className="p-8 bg-gradient-to-br from-white to-purple-50 border-0 shadow-xl hover:shadow-2xl transition-all cursor-pointer group-hover:scale-105">
              <TrendingUp className="w-10 h-10 text-purple-600 mb-3" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">View Analytics</h3>
              <p className="text-sm text-gray-600 mb-4">Monitor system performance and metrics</p>
              <div className="text-sm font-semibold text-purple-600">{completionRate}% resolved</div>
            </Card>
          </Link>
        </div>

        {/* Quick Info */}
        <Card className="p-6 bg-white/95 border-0 shadow-xl">
          <h3 className="text-lg font-bold text-gray-900 mb-4">System Status</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-gray-700"><span className="font-semibold">Average Resolution Time:</span> 3-5 days</p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-gray-700"><span className="font-semibold">Citizen Satisfaction:</span> 92%</p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
              <p className="text-gray-700"><span className="font-semibold">Active Departments:</span> 7</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
