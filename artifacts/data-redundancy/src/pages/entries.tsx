import * as React from "react"
import { Link, useLocation } from "wouter"
import { format } from "date-fns"
import { useListEntries, getListEntriesQueryKey } from "@workspace/api-client-react"
import { Shell } from "@/components/layout/shell"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, Eye, FilterX, Clock } from "lucide-react"

export default function Entries() {
  const [search, setSearch] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string | undefined>(undefined)
  const [categoryFilter, setCategoryFilter] = React.useState<string | undefined>(undefined)
  
  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500)
    return () => clearTimeout(timer)
  }, [search])

  const { data, isLoading } = useListEntries({
    search: debouncedSearch || undefined,
    status: statusFilter as any || undefined,
    category: categoryFilter || undefined,
    limit: 50,
  })

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-full overflow-hidden p-8 gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Data Entries</h1>
          <p className="text-muted-foreground mt-1 font-mono text-sm">Browse, filter, and inspect database records</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-card/50 p-4 rounded-lg border">
          <div className="flex flex-1 items-center gap-4 w-full sm:w-auto">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search content or source..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={statusFilter || "all"} onValueChange={(v) => setStatusFilter(v === "all" ? undefined : v)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="unique">Unique</SelectItem>
                <SelectItem value="redundant">Redundant</SelectItem>
                <SelectItem value="false_positive">False Positive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {(search || statusFilter || categoryFilter) && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => { setSearch(""); setStatusFilter(undefined); setCategoryFilter(undefined); }}
              className="text-muted-foreground"
            >
              <FilterX className="h-4 w-4 mr-2" />
              Clear Filters
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-hidden flex flex-col rounded-md border shadow-sm bg-card">
          <div className="overflow-auto flex-1">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted/90 backdrop-blur">
                <TableRow>
                  <TableHead className="w-[80px]">ID</TableHead>
                  <TableHead>Content</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="w-[120px]">Status</TableHead>
                  <TableHead className="w-[150px]">Created</TableHead>
                  <TableHead className="w-[80px] text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-full max-w-md" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : data?.entries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-48 text-center text-muted-foreground font-mono">
                      No entries found matching your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  data?.entries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="font-mono text-muted-foreground">#{entry.id}</TableCell>
                      <TableCell className="max-w-md truncate" title={entry.content}>
                        {entry.content}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">{entry.category}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">{entry.source}</TableCell>
                      <TableCell>
                        <Badge variant={entry.status as any}>
                          {entry.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs font-mono flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {format(new Date(entry.createdAt), "MMM d, HH:mm")}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" asChild>
                          <Link href={`/entries/${entry.id}`}>
                            <Eye className="h-4 w-4" />
                            <span className="sr-only">View</span>
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {data && (
            <div className="p-4 border-t bg-muted/30 text-sm text-muted-foreground font-mono flex justify-between items-center">
              <span>Showing {data.entries.length} of {data.total} entries</span>
            </div>
          )}
        </div>
      </div>
    </Shell>
  )
}
