"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { Plus, LogOut, AlertCircle, CheckCircle2, Clock, FileText } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function CitizenDashboard() {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("ALL")
  const router = useRouter()

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("http://localhost:8080/api/complaints/my-complaints", {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        setComplaints(data)
      } catch (err) {
        console.error("Error fetching complaints:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchComplaints()
  }, [])

  const handleLogout = () => {
    localStorage.clear()
    router.push("/")
  }

  const filteredComplaints = filter === "ALL" 
    ? complaints 
    : complaints.filter((c: any) => c.status === filter)

  const getStatusColor = (status: string) => {
    switch (status) {
      case "RESOLVED":
        return "bg-green-100 text-green-800 border-green-300"
      case "IN_PROGRESS":
        return "bg-amber-100 text-amber-800 border-amber-300"
      case "PENDING":
        return "bg-blue-100 text-blue-800 border-blue-300"
      case "DECLINED":
        return "bg-red-100 text-red-800 border-red-300"
      default:
        return "bg-gray-100 text-gray-800 border-gray-300"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "RESOLVED":
        return <CheckCircle2 className="w-4 h-4" />
      case "IN_PROGRESS":
        return <Clock className="w-4 h-4" />
      case "DECLINED":
        return <AlertCircle className="w-4 h-4" />
      default:
        return <FileText className="w-4 h-4" />
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header Navigation */}
      <nav className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
              Citizen Portal
            </h1>
            <p className="text-sm text-gray-600 mt-1">Report and track civic issues</p>
          </div>
          <Button variant="outline" onClick={handleLogout} className="border-red-300 text-red-600 hover:bg-red-50">
            <LogOut className="w-4 h-4 mr-2" /> Logout
          </Button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6 border-l-4 border-l-indigo-600">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Total Reports</p>
                <p className="text-3xl font-bold mt-2">{complaints.length}</p>
              </div>
              <FileText className="w-10 h-10 text-indigo-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6 border-l-4 border-l-green-600">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Resolved</p>
                <p className="text-3xl font-bold mt-2">
                  {complaints.filter((c: any) => c.status === "RESOLVED").length}
                </p>
              </div>
              <CheckCircle2 className="w-10 h-10 text-green-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6 border-l-4 border-l-amber-600">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">In Progress</p>
                <p className="text-3xl font-bold mt-2">
                  {complaints.filter((c: any) => c.status === "IN_PROGRESS").length}
                </p>
              </div>
              <Clock className="w-10 h-10 text-amber-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6 border-l-4 border-l-red-600">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Pending Review</p>
                <p className="text-3xl font-bold mt-2">
                  {complaints.filter((c: any) => c.status === "PENDING").length}
                </p>
              </div>
              <AlertCircle className="w-10 h-10 text-red-600 opacity-20" />
            </div>
          </Card>
        </div>

        {/* Action Button */}
        <div className="mb-8 flex gap-4">
          <Link href="/citizen/report" className="flex-1 md:flex-none">
            <Button className="w-full md:w-auto bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white shadow-lg">
              <Plus className="w-4 h-4 mr-2" /> Report New Issue
            </Button>
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {["ALL", "PENDING", "IN_PROGRESS", "RESOLVED", "DECLINED"].map((status) => (
            <Button
              key={status}
              variant={filter === status ? "default" : "outline"}
              onClick={() => setFilter(status)}
              className={`whitespace-nowrap ${
                filter === status
                  ? "bg-indigo-600 text-white"
                  : "border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              {status}
            </Button>
          ))}
        </div>

        {/* Complaints List */}
        <div className="space-y-4">
          {loading ? (
            <Card className="p-8 text-center text-gray-600">Loading your reports...</Card>
          ) : filteredComplaints.length === 0 ? (
            <Card className="p-8 text-center">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 font-medium">No reports found</p>
              <p className="text-sm text-gray-500 mt-1">
                {filter === "ALL" ? "Start by reporting your first issue" : `No ${filter.toLowerCase()} reports`}
              </p>
            </Card>
          ) : (
            filteredComplaints.map((complaint: any) => (
              <Card key={complaint.id} className="p-6 hover:shadow-lg transition-shadow border-l-4 border-l-indigo-600">
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Image */}
                  {complaint.imageUrl && (
                    <div className="md:w-32 md:h-32 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0">
                      <img
                        src={complaint.imageUrl || "/placeholder.svg"}
                        alt={complaint.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {/* Details */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{complaint.title}</h3>
                        <p className="text-xs text-gray-500 mt-1">ID: {complaint.id}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border flex items-center gap-2 ${getStatusColor(complaint.status)}`}>
                        {getStatusIcon(complaint.status)}
                        {complaint.status}
                      </span>
                    </div>

                    <p className="text-gray-700 text-sm mb-3">{complaint.description}</p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Category</p>
                        <p className="font-medium text-gray-900">{complaint.category}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Location</p>
                        <p className="font-medium text-gray-900">{complaint.location}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Date</p>
                        <p className="font-medium text-gray-900">{new Date(complaint.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Department</p>
                        <p className="font-medium text-gray-900">{complaint.department || "Pending"}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
