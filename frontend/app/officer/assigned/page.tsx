"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { ArrowLeft, CheckCircle2, Clock, AlertCircle, ImageIcon } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"

export default function AssignedIssuesPage() {
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("IN_PROGRESS")
  const [selectedIssue, setSelectedIssue] = useState<any>(null)
  const [showModal, setShowModal] = useState(false)
  const [action, setAction] = useState<"progress" | "resolve" | null>(null)
  const [statusUpdate, setStatusUpdate] = useState("")

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("http://localhost:8080/api/officer/assigned", {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        setIssues(data)
      } catch (err) {
        console.error("Error fetching issues:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchIssues()
  }, [])

  const filteredIssues = issues.filter((issue: any) =>
    filter === "ALL" ? true : issue.status === filter
  )

  const handleStatusUpdate = async (newStatus: string) => {
    if (!selectedIssue) return
    try {
      const token = localStorage.getItem("token")
      await fetch(`http://localhost:8080/api/officer/issues/${selectedIssue.id}/status`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus, update: statusUpdate }),
      })
      setShowModal(false)
      setSelectedIssue(null)
      setStatusUpdate("")
      window.location.reload()
    } catch (err) {
      console.error("Error updating status:", err)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "IN_PROGRESS": return "bg-amber-100 text-amber-800 border-amber-300"
      case "RESOLVED": return "bg-green-100 text-green-800 border-green-300"
      case "PENDING": return "bg-blue-100 text-blue-800 border-blue-300"
      default: return "bg-gray-100 text-gray-800 border-gray-300"
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <Link href="/officer" className="inline-block p-6">
        <Button variant="ghost" size="sm" className="text-indigo-600 hover:bg-indigo-50">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
        </Button>
      </Link>

      <div className="max-w-7xl mx-auto px-6 pb-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Assigned Issues</h1>
          <p className="text-gray-600 mt-1">Track and update the status of your assigned complaints</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {["ALL", "PENDING", "IN_PROGRESS", "RESOLVED"].map((status) => (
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

        {/* Issues List */}
        <div className="space-y-4">
          {loading ? (
            <Card className="p-8 text-center text-gray-600">Loading assigned issues...</Card>
          ) : filteredIssues.length === 0 ? (
            <Card className="p-8 text-center">
              <CheckCircle2 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 font-medium">No issues found</p>
              <p className="text-sm text-gray-500 mt-1">
                {filter === "ALL"
                  ? "No assigned issues"
                  : `No ${filter.toLowerCase()} issues`}
              </p>
            </Card>
          ) : (
            filteredIssues.map((issue: any) => (
              <Card
                key={issue.id}
                className="p-6 hover:shadow-lg transition-shadow border-l-4 border-l-emerald-600 cursor-pointer"
                onClick={() => {
                  setSelectedIssue(issue)
                  setShowModal(true)
                }}
              >
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Image */}
                  {issue.imageUrl ? (
                    <div className="md:w-32 md:h-32 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0">
                      <img
                        src={issue.imageUrl || "/placeholder.svg"}
                        alt={issue.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="md:w-32 md:h-32 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0">
                      <ImageIcon className="w-8 h-8 text-gray-400" />
                    </div>
                  )}

                  {/* Details */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">{issue.title}</h3>
                        <p className="text-xs text-gray-500 mt-1">ID: {issue.id} • Citizen: {issue.citizenName}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${getStatusColor(issue.status)}`}>
                        {issue.status}
                      </span>
                    </div>

                    <p className="text-gray-700 text-sm mb-3">{issue.description}</p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Category</p>
                        <p className="font-medium text-gray-900">{issue.category}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Location</p>
                        <p className="font-medium text-gray-900">{issue.location}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Assigned Date</p>
                        <p className="font-medium text-gray-900">{new Date(issue.assignedDate).toLocaleDateString()}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Days Pending</p>
                        <p className="font-medium text-gray-900">
                          {Math.floor((new Date().getTime() - new Date(issue.assignedDate).getTime()) / (1000 * 60 * 60 * 24))} days
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Modal */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Issue Details</DialogTitle>
          </DialogHeader>

          {selectedIssue && (
            <div className="space-y-4">
              {selectedIssue.imageUrl && (
                <img
                  src={selectedIssue.imageUrl || "/placeholder.svg"}
                  alt={selectedIssue.title}
                  className="w-full max-h-96 object-cover rounded-lg"
                />
              )}

              <div className="space-y-2">
                <p><strong>Title:</strong> {selectedIssue.title}</p>
                <p><strong>Description:</strong> {selectedIssue.description}</p>
                <p><strong>Category:</strong> {selectedIssue.category}</p>
                <p><strong>Location:</strong> {selectedIssue.location}</p>
                <p><strong>Citizen:</strong> {selectedIssue.citizenName} ({selectedIssue.citizenPhone})</p>
                <p><strong>Status:</strong> {selectedIssue.status}</p>
                <p><strong>Assigned:</strong> {new Date(selectedIssue.assignedDate).toLocaleDateString()}</p>
              </div>

              {selectedIssue.status !== "RESOLVED" && (
                <>
                  {action === "progress" && (
                    <div className="space-y-3 bg-amber-50 p-4 rounded-lg border border-amber-200">
                      <label className="block text-sm font-semibold">Progress Update</label>
                      <textarea
                        value={statusUpdate}
                        onChange={(e) => setStatusUpdate(e.target.value)}
                        className="w-full px-3 py-2 border border-amber-300 rounded-lg text-sm"
                        placeholder="Describe the work in progress..."
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleStatusUpdate("IN_PROGRESS")}
                          className="bg-amber-600 hover:bg-amber-700 flex-1"
                        >
                          Update Progress
                        </Button>
                        <Button variant="outline" onClick={() => setAction(null)} className="flex-1">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {action === "resolve" && (
                    <div className="space-y-3 bg-green-50 p-4 rounded-lg border border-green-200">
                      <label className="block text-sm font-semibold">Resolution Details</label>
                      <textarea
                        value={statusUpdate}
                        onChange={(e) => setStatusUpdate(e.target.value)}
                        className="w-full px-3 py-2 border border-green-300 rounded-lg text-sm"
                        placeholder="Describe how the issue was resolved..."
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleStatusUpdate("RESOLVED")}
                          className="bg-green-600 hover:bg-green-700 flex-1"
                        >
                          Mark as Resolved
                        </Button>
                        <Button variant="outline" onClick={() => setAction(null)} className="flex-1">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {!action && (
                    <div className="flex gap-2 bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <Button
                        onClick={() => setAction("progress")}
                        className="flex-1 bg-amber-600 hover:bg-amber-700"
                      >
                        <Clock className="w-4 h-4 mr-2" /> In Progress
                      </Button>
                      <Button
                        onClick={() => setAction("resolve")}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" /> Resolve
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowModal(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
