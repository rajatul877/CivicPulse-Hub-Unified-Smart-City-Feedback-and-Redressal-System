'use client'

import React, { JSX } from 'react'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

type DeptItem = { department?: string; count: number }
type StatusItem = { status?: string; count: number }
type TimePoint = { label: string; count: number }

export default function AdminAnalyticsPage(): JSX.Element {
  const [total, setTotal] = useState<number | null>(null)
  const [byDept, setByDept] = useState<DeptItem[]>([])
  const [byStatus, setByStatus] = useState<StatusItem[]>([])
  const [timeSeries, setTimeSeries] = useState<TimePoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAll()
  }, [])

  async function fetchJsonOrEmpty(url: string): Promise<{ message?: string; data: any }>
  {
    const res = await fetch(url, { credentials: 'include' })
    if (res.status === 401) throw new Error('Unauthorized — admin login required')
    if (!res.ok) return { message: 'No data available yet', data: [] }
    const body = await res.json()
    // Accept two shapes: {data: [...]} or direct array/object
    if (Array.isArray(body)) return { data: body }
    if (body == null) return { message: 'No data available yet', data: [] }
    if (body.data !== undefined) return { data: body.data }
    // Some endpoints return direct map like { total: 10 } or { total: { total: 10 } }
    return { data: body }
  }

  async function fetchAll() {
    try {
      setLoading(true)
      setError(null)

      const base = '/api/analytics'
      const [t, dept, status, ts] = await Promise.all([
        fetchJsonOrEmpty(base + '/total-complaints'),
        fetchJsonOrEmpty(base + '/by-department'),
        fetchJsonOrEmpty(base + '/by-status'),
        fetchJsonOrEmpty(base + '/time-series?period=month')
      ])

      // Normalize total value from multiple possible shapes
      if (t && t.data && typeof (t.data.total) !== 'undefined') {
        setTotal(Number(t.data.total))
      } else if (t && typeof (t.data) === 'number') {
        setTotal(Number(t.data))
      } else {
        setTotal(null)
      }

      setByDept(Array.isArray(dept.data) ? dept.data as DeptItem[] : [])
      setByStatus(Array.isArray(status.data) ? status.data as StatusItem[] : [])
      setTimeSeries(Array.isArray(ts.data) ? ts.data as TimePoint[] : [])

      setLoading(false)
    } catch (err: any) {
      setError(err.message || String(err))
      setLoading(false)
    }
  }

  const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6']

  if (loading) return <div className="p-8">Loading analytics...</div>
  if (error) return <div className="p-8 text-red-600">{error}</div>

  const hasData = (total || byDept.length > 0 || byStatus.length > 0 || timeSeries.length > 0)

  if (!hasData) {
    return (
      <div className="min-h-screen p-8">
        <Card>
          <CardHeader>
            <CardTitle>Admin Analytics</CardTitle>
            <CardDescription>Real complaint data is used to render charts</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <p className="text-lg">No data available yet</p>
              <p className="text-sm text-gray-500 mt-2">No user-submitted complaints found in the database.</p>
            </div>
            <div className="text-right">
              <Link href="/admin">
                <Button variant="outline">Back to Admin</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Admin Analytics</h1>
          <div>
            <Link href="/admin">
              <Button variant="outline">Back to Admin</Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Total Complaints</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{total ?? 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>By Department</CardTitle>
            </CardHeader>
            <CardContent>
              {byDept.length === 0 ? (
                <p className="text-sm text-gray-500">No data</p>
              ) : (
                <ul className="text-sm">
                  {byDept.map((d, i: number) => (
                    <li key={d.department ?? i} className="flex justify-between">
                      <span>{d.department ?? '—'}</span>
                      <span className="font-semibold">{d.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>By Status</CardTitle>
            </CardHeader>
            <CardContent>
              {byStatus.length === 0 ? (
                <p className="text-sm text-gray-500">No data</p>
              ) : (
                <ul className="text-sm">
                  {byStatus.map((s, i: number) => (
                    <li key={s.status ?? i} className="flex justify-between">
                      <span>{s.status ?? '—'}</span>
                      <span className="font-semibold">{s.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Time Series (months)</CardTitle>
            </CardHeader>
            <CardContent>
              {timeSeries.length === 0 ? (
                <p className="text-sm text-gray-500">No data</p>
              ) : (
                <p className="text-sm">Showing last {timeSeries.length} months</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Complaints by Department</CardTitle>
            </CardHeader>
            <CardContent className="h-80">
              {byDept.length === 0 ? (
                <div className="p-6 text-center">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byDept}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="department" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" fill="#4F46E5" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Issue Status</CardTitle>
            </CardHeader>
            <CardContent className="h-80">
              {byStatus.length === 0 ? (
                <div className="p-6 text-center">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={byStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={100} label>
                      {byStatus.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Complaints Timeline</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            {timeSeries.length === 0 ? (
              <div className="p-6 text-center">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeries}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="count" stroke="#4F46E5" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  )
}
