"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { ArrowLeft, Check, X, Send, ImageIcon } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { toast } from '@/hooks/use-toast'

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("PENDING")
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null)
  const [showModal, setShowModal] = useState(false)
  const [action, setAction] = useState<"approve" | "decline" | "assign" | null>(null)
  const [department, setDepartment] = useState("")
  const [remark, setRemark] = useState("")
  const [officers, setOfficers] = useState<any[]>([])
  const [selectedOfficerId, setSelectedOfficerId] = useState<number | null>(null)

  useEffect(() => {
    getComplaints()
  }, [])

  const getComplaints = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch("http://localhost:8080/api/admin/complaints", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const text = await response.text().catch(() => '');
        console.error('[v0] Failed fetching complaints', response.status, text)
        setComplaints([])
        return
      }

      const data = await response.json()
      // backend may return an object with a `value` array (e.g., from some wrappers)
      const list = Array.isArray(data) ? data : (data.value || data)
      // normalize image field (backend may use imageUrl or imagePath)
      const normalized = (list || []).map((c: any) => ({
        ...c,
        imageUrl: c.imageUrl || c.imagePath || null,
      }))
      setComplaints(normalized)
    } catch (err) {
      console.log("[v0] Error fetching complaints:", err)
    } finally {
      setLoading(false)
    }
  }

  // When department changes while assigning, fetch officers for that department
  useEffect(() => {
    const fetchOfficers = async (dept: string) => {
      try {
        const token = localStorage.getItem("token")
        const q = dept ? `?department=${encodeURIComponent(dept)}` : ""
        const res = await fetch(`http://localhost:8080/api/admin/officers${q}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await res.json()
        setOfficers(data || [])
      } catch (err) {
        console.log("Error fetching officers:", err)
        setOfficers([])
      }
    }

    if (action === "assign") {
      const deptToUse = department || selectedComplaint?.department || selectedComplaint?.category
      if (deptToUse) fetchOfficers(deptToUse)
    }
  }, [department, action, selectedComplaint])

  // Real-time updates: subscribe to server-sent events and refresh complaints on updates
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return

    // EventSource doesn't allow Authorization header, pass token as query param for local dev
    const url = `http://localhost:8080/api/admin/complaints/stream?token=${encodeURIComponent(token)}`
    const es = new EventSource(url)

    es.addEventListener('complaint-update', async (e: any) => {
      try {
        // simple approach: re-fetch full list
        await getComplaints()
        toast({ title: 'Updated', description: 'Complaint list refreshed' })
      } catch (err) {
        console.error('Error handling SSE update', err)
      }
    })

    es.onerror = (err) => {
      console.warn('SSE connection error, closing', err)
      es.close()
    }

    return () => {
      es.close()
    }
  }, [])

  const filteredComplaints = complaints.filter((c: any) => 
    filter === "ALL" ? true : c.status === filter
  )

  const handleApprove = async () => {
    if (!selectedComplaint) return
    try {
      const token = localStorage.getItem("token")
      await fetch(`http://localhost:8080/api/admin/complaints/${selectedComplaint.id}/approve`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ remark }),
      })
      setShowModal(false)
      setSelectedComplaint(null)
      window.location.reload()
    } catch (err) {
      console.log("[v0] Error approving complaint:", err)
    }
  }

  const handleDecline = async () => {
    if (!selectedComplaint) return
    try {
      const token = localStorage.getItem("token")
      await fetch(`http://localhost:8080/api/admin/complaints/${selectedComplaint.id}/decline`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ remark }),
      })
      setShowModal(false)
      setSelectedComplaint(null)
      window.location.reload()
    } catch (err) {
      console.log("[v0] Error declining complaint:", err)
    }
  }

  const handleAssign = async () => {
    if (!selectedComplaint) return
    try {
      const token = localStorage.getItem("token")

      // If an officer is selected, call the officer-assign endpoint
      if (selectedOfficerId) {
        const res = await fetch(`http://localhost:8080/api/admin/complaints/${selectedComplaint.id}/assign/${selectedOfficerId}`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          console.error("Assign to officer failed:", body)
          return
        }
      } else {
        // assign by department
        if (!department) {
          console.warn("No department selected for assignment")
          return
        }
        const res = await fetch(`http://localhost:8080/api/admin/complaints/${selectedComplaint.id}/assign`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ department, remark }),
        })
        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          console.error("Assign to department failed:", body)
          return
        }
      }

      // success: refresh list and close modal
      setShowModal(false)
      setSelectedComplaint(null)
      setDepartment("")
      setSelectedOfficerId(null)
      setRemark("")
      // Ensure the updated complaint will be visible (assignment moves status to IN_PROGRESS)
      setFilter("ALL")
      await getComplaints()
      // Show a success toast so admin gets immediate feedback
      try {
        toast({
          title: 'Assignment Successful',
          description: `Complaint #${selectedComplaint.id} assigned`,
        })
      } catch (e) {
        // ignore toast errors
      }
    } catch (err) {
      console.log("[v0] Error assigning complaint:", err)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING": return "bg-orange-100 text-orange-800 border-orange-300"
      case "IN_PROGRESS": return "bg-amber-100 text-amber-800 border-amber-300"
      case "RESOLVED": return "bg-green-100 text-green-800 border-green-300"
      case "DECLINED": return "bg-red-100 text-red-800 border-red-300"
      default: return "bg-gray-100 text-gray-800 border-gray-300"
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <Link href="/admin" className="inline-block p-6">
        <Button variant="ghost" size="sm" className="text-indigo-600 hover:bg-indigo-50">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
        </Button>
      </Link>

      <div className="max-w-7xl mx-auto px-6 pb-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Complaint Management</h1>
          <p className="text-gray-600 mt-1">Review and manage citizen complaints</p>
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
            <Card className="p-8 text-center text-gray-600">Loading complaints...</Card>
          ) : filteredComplaints.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-gray-600 font-medium">No complaints found</p>
            </Card>
          ) : (
            filteredComplaints.map((complaint: any) => (
              <Card
                key={complaint.id}
                className="p-6 hover:shadow-lg transition-shadow border-l-4 border-l-indigo-600 cursor-pointer"
                onClick={() => {
                  setSelectedComplaint(complaint)
                  setShowModal(true)
                }}
              >
                <div className="flex flex-col md:flex-row gap-6">
                  {/* Image */}
                  {complaint.imageUrl ? (
                    <div className="md:w-32 md:h-32 rounded-lg overflow-hidden bg-gray-200 flex-shrink-0">
                      <img
                        src={complaint.imageUrl || "/placeholder.svg"}
                        alt={complaint.title}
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
                        <h3 className="text-lg font-bold text-gray-900">{complaint.title}</h3>
                        <p className="text-xs text-gray-500 mt-1">ID: {complaint.id} • Citizen: {complaint.citizenName}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${getStatusColor(complaint.status)}`}>
                        {complaint.status}
                      </span>
                    </div>

                    <p className="text-gray-700 text-sm mb-3">{complaint.description}</p>

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Category</p>
                        <p className="font-medium text-gray-900">{complaint.category}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Location</p>
                        <p className="font-medium text-gray-900">{complaint.location}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Phone</p>
                        <p className="font-medium text-gray-900">{complaint.citizenPhone}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Date</p>
                        <p className="font-medium text-gray-900">{new Date(complaint.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-600 text-xs">Department</p>
                        <p className="font-medium text-gray-900">{complaint.department || "Unassigned"}</p>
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
            <DialogTitle>Complaint Details</DialogTitle>
          </DialogHeader>

          {selectedComplaint && (
            <div className="space-y-4">
              {selectedComplaint.imageUrl && (
                <img
                  src={selectedComplaint.imageUrl || "/placeholder.svg"}
                  alt={selectedComplaint.title}
                  className="w-full max-h-96 object-cover rounded-lg"
                />
              )}

              <div className="space-y-2">
                <p><strong>Title:</strong> {selectedComplaint.title}</p>
                <p><strong>Description:</strong> {selectedComplaint.description}</p>
                <p><strong>Category:</strong> {selectedComplaint.category}</p>
                <p><strong>Location:</strong> {selectedComplaint.location}</p>
                <p><strong>Citizen:</strong> {selectedComplaint.citizenName} ({selectedComplaint.citizenPhone})</p>
                <p><strong>Status:</strong> {selectedComplaint.status}</p>
              </div>

              {selectedComplaint.status === "PENDING" && (
                <>
                  {action === "approve" && (
                    <div className="space-y-3 bg-green-50 p-4 rounded-lg border border-green-200">
                      <label className="block text-sm font-semibold">Remark (Optional)</label>
                      <textarea
                        value={remark}
                        onChange={(e) => setRemark(e.target.value)}
                        className="w-full px-3 py-2 border border-green-300 rounded-lg text-sm"
                        placeholder="Add any remarks..."
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <Button onClick={handleApprove} className="bg-green-600 hover:bg-green-700 flex-1">
                          Confirm Approval
                        </Button>
                        <Button variant="outline" onClick={() => setAction(null)} className="flex-1">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {action === "decline" && (
                    <div className="space-y-3 bg-red-50 p-4 rounded-lg border border-red-200">
                      <label className="block text-sm font-semibold">Reason for Decline</label>
                      <textarea
                        value={remark}
                        onChange={(e) => setRemark(e.target.value)}
                        className="w-full px-3 py-2 border border-red-300 rounded-lg text-sm"
                        placeholder="Explain why this complaint is being declined..."
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <Button onClick={handleDecline} className="bg-red-600 hover:bg-red-700 flex-1">
                          Confirm Decline
                        </Button>
                        <Button variant="outline" onClick={() => setAction(null)} className="flex-1">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {action === "assign" && (
                    <div className="space-y-3 bg-blue-50 p-4 rounded-lg border border-blue-200">
                      <label className="block text-sm font-semibold">Assign to Department</label>
                      <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full px-3 py-2 border border-blue-300 rounded-lg text-sm"
                      >
                        <option value="">Select Department</option>
                        <option value="SANITATION">Sanitation Department</option>
                        <option value="ROADS">Roads & Highways</option>
                        <option value="WATER">Water Authority</option>
                        <option value="ELECTRICITY">Electricity Department</option>
                        <option value="PARKS">Parks & Recreation</option>
                      </select>
                      <textarea
                        value={remark}
                        onChange={(e) => setRemark(e.target.value)}
                        className="w-full px-3 py-2 border border-blue-300 rounded-lg text-sm"
                        placeholder="Add notes for the department..."
                        rows={2}
                      />
                      {/* Officer selector: fetched based on department */}
                      {officers.length > 0 && (
                        <div>
                          <label className="block text-sm font-semibold mt-2">Assign to Officer</label>
                          <select
                            value={selectedOfficerId ?? ""}
                            onChange={(e) => setSelectedOfficerId(e.target.value ? Number(e.target.value) : null)}
                            className="w-full px-3 py-2 border border-blue-300 rounded-lg text-sm"
                          >
                            <option value="">Select Officer (or leave blank to assign department only)</option>
                            {officers.map((o: any) => (
                              <option key={o.id} value={o.id}>{o.fullName} — {o.department || o.email}</option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button onClick={handleAssign} className="bg-blue-600 hover:bg-blue-700 flex-1">
                          Assign Now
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
                        onClick={() => setAction("approve")}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <Check className="w-4 h-4 mr-2" /> Approve
                      </Button>
                      <Button
                        onClick={() => setAction("decline")}
                        variant="outline"
                        className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
                      >
                        <X className="w-4 h-4 mr-2" /> Decline
                      </Button>
                      <Button
                        onClick={() => setAction("assign")}
                        className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                      >
                        <Send className="w-4 h-4 mr-2" /> Assign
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
