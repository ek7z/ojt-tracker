import { useEffect, useState, useRef } from 'react'
import { Users, Search } from 'lucide-react'
import { supervisorsApi } from '../../api/supervisorsApi'
import Sidebar from '../../components/Sidebar'
import Header from '../../components/Header'
import BackToTop from '../../components/ui/BackToTop'

const SupervisorInterns = () => {
  const [allInterns, setAllInterns] = useState([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState('')
  const [search, setSearch]         = useState('')
  const [statusFilter, setStatus]   = useState('')
  const scrollRef = useRef(null)

  useEffect(() => {
    import('../../api/axios').then(({ default: api }) => {
      api.get('/supervisors/me')
        .then((res) => {
          const supId = res.data.data?.id
          if (!supId) { setError('Supervisor profile not found.'); setLoading(false); return }
          return supervisorsApi.getAssigned(supId)
        })
        .then((r) => { if (r) setAllInterns(r.data.data ?? []) })
        .catch(() => setError('Failed to load assigned interns.'))
        .finally(() => setLoading(false))
    })
  }, [])

  const interns = allInterns.filter((i) => {
    const q = search.toLowerCase()
    const matchSearch = !q || `${i.first_name} ${i.last_name} ${i.email} ${i.school} ${i.course}`.toLowerCase().includes(q)
    const matchStatus = !statusFilter || (statusFilter === 'active' ? i.is_active : !i.is_active)
    return matchSearch && matchStatus
  })

  const SkeletonRow = () => (
    <tr>{[...Array(5)].map((_, i) => <td key={i} className="px-4 py-3"><div className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" /></td>)}</tr>
  )

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-[#0f1117]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="My Interns" />
        <main ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">

          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-600">{error}</div>
          )}

          {/* Search + filter */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Search interns..." value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-600 dark:bg-[#1e2433] dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
            <select value={statusFilter} onChange={(e) => setStatus(e.target.value)}
              className="border border-gray-200 dark:border-gray-600 dark:bg-[#1e2433] dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            {(search || statusFilter) && (
              <button onClick={() => { setSearch(''); setStatus('') }}
                className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
                Clear
              </button>
            )}
            {!loading && (
              <span className="ml-auto text-xs text-gray-400">
                {interns.length} of {allInterns.length} intern{allInterns.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          <div className="bg-white dark:bg-[#1e2433] rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-800/50">
                  <tr>
                    {['Name', 'Email', 'School / Course', 'Progress', 'Status'].map((h) => (
                      <th key={h} className="px-4 py-3 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? [...Array(4)].map((_, i) => <SkeletonRow key={i} />)
                    : !interns.length
                      ? <tr><td colSpan={5} className="px-4 py-16 text-center">
                          <div className="flex flex-col items-center gap-3">
                            <div className="p-4 rounded-full bg-gray-100 dark:bg-gray-700"><Users className="w-8 h-8 text-gray-300 dark:text-gray-500" /></div>
                            <p className="text-sm text-gray-400">{search || statusFilter ? 'No interns match your filters.' : 'No interns assigned to you yet.'}</p>
                          </div>
                        </td></tr>
                      : interns.map((intern) => {
                          const pct      = parseFloat(intern.completion_pct ?? 0)
                          const barColor = pct >= 100 ? 'bg-green-500' : pct >= 75 ? 'bg-yellow-400' : 'bg-indigo-600'
                          return (
                            <tr key={intern.id} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">
                              <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-100">{intern.first_name} {intern.last_name}</td>
                              <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{intern.email}</td>
                              <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                                <p className="truncate max-w-[180px]">{intern.school}</p>
                                <p className="text-xs text-gray-400 truncate max-w-[180px]">{intern.course}</p>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-24 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                                    <div className={`${barColor} h-1.5 rounded-full`} style={{ width: `${Math.min(pct, 100)}%` }} />
                                  </div>
                                  <span className="text-xs text-gray-500 dark:text-gray-400">{pct.toFixed(0)}%</span>
                                </div>
                                <p className="text-xs text-gray-400 mt-0.5">{intern.hours_rendered}h / {intern.required_hours}h</p>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${intern.is_active ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400' : 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-400'}`}>
                                  {intern.is_active ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                            </tr>
                          )
                        })
                  }
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
      <BackToTop scrollRef={scrollRef} />
    </div>
  )
}

export default SupervisorInterns
