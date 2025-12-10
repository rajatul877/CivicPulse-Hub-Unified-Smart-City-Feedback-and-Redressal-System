"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { LogOut, CheckCircle2, Clock, AlertCircle, Zap } from 'lucide-react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function OfficerDashboard() {
  const [stats, setStats] = useState({ assigned: 0, inProgress: 0, resolved: 0, completion: 0 })
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("http://localhost:8080/api/officer/stats", {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        setStats(data)
      } catch (err) {
        console.error("Error fetching stats:", err)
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

  const pendingIssues = stats.assigned - stats.inProgress - stats.resolved

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-900 via-teal-900 to-emerald-900">
      {/* Header Navigation */}
      <nav className="bg-white/10 backdrop-blur-md shadow-lg sticky top-0 z-50 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-white">
              Officer Dashboard
            </h1>
            <p className="text-emerald-200 text-sm mt-1">Track and resolve assigned issues</p>
          </div>
          <Button variant="outline" onClick={handleLogout} className="border-red-400 text-red-300 hover:bg-red-950">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* KPI Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="p-6 bg-white/95 border-0 shadow-xl hover:shadow-2xl transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Total Assigned</p>
                <p className="text-4xl font-bold text-indigo-600 mt-2">{stats.assigned}</p>
              </div>
              <AlertCircle className="w-12 h-12 text-indigo-600 opacity-20" />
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
                <p className="text-gray-600 text-sm font-medium">Pending Action</p>
                <p className="text-4xl font-bold text-red-600 mt-2">{pendingIssues}</p>
              </div>
              <Zap className="w-12 h-12 text-red-600 opacity-20" />
            </div>
          </Card>
        </div>

        {/* Action Card */}
        <Link href="/officer/assigned" className="group">
          <Card className="p-8 bg-gradient-to-r from-white to-emerald-50 border-0 shadow-xl hover:shadow-2xl transition-all cursor-pointer group-hover:scale-105">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">View Assigned Issues</h3>
                <p className="text-gray-600">{stats.assigned} total issues assigned • {pendingIssues} pending action</p>
              </div>
              <CheckCircle2 className="w-16 h-16 text-emerald-600 opacity-20" />
            </div>
          </Card>
        </Link>

        {/* Performance Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <Card className="p-6 bg-white/95 border-0 shadow-xl">
            <h3 className="font-bold text-gray-900 mb-4">Performance</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Completion Rate</span>
                  <span className="font-bold text-green-600">{stats.resolved}/{stats.assigned}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full transition-all"
                    style={{ width: `${stats.assigned > 0 ? (stats.resolved / stats.assigned) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-white/95 border-0 shadow-xl">
            <h3 className="font-bold text-gray-900 mb-4">Quick Stats</h3>
            <div className="space-y-2 text-sm">
              <p className="text-gray-700"><strong>Avg Resolution:</strong> 2-3 days</p>
              <p className="text-gray-700"><strong>On-Time Completion:</strong> 95%</p>
              <p className="text-gray-700"><strong>Citizen Rating:</strong> 4.8/5 ⭐</p>
            </div>
          </Card>

          <Card className="p-6 bg-white/95 border-0 shadow-xl">
            <h3 className="font-bold text-gray-900 mb-4">Priority Focus</h3>
            <div className="space-y-2">
              <p className="text-sm text-gray-700">Focus on resolving:</p>
              <ul className="text-sm space-y-1">
                <li>✓ High priority issues</li>
                <li>✓ Overdue complaints</li>
                <li>✓ Pending assignments</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
