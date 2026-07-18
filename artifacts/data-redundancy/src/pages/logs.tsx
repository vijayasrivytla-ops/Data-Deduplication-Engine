import * as React from "react"
import { Link } from "wouter"
import { format } from "date-fns"
import { useListValidationLogs } from "@workspace/api-client-react"
import { Shell } from "@/components/layout/shell"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Activity, ArrowRight, ShieldCheck, ServerCrash, AlertTriangle } from "lucide-react"

export default function Logs() {
  const { data, isLoading } = useListValidationLogs({ limit: 100 })

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-full overflow-hidden p-8 gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <Activity className="h-8 w-8 text-primary" />
            Validation Logs
          </h1>
          <p className="text-muted-foreground mt-1 font-mono text-sm">Audit trail of all data cloudspace decisions</p>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col rounded-md border shadow-sm bg-card">
          <div className="overflow-auto flex-1">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-muted/90 backdrop-blur">
                <TableRow>
                  <TableHead className="w-[150px]">Timestamp</TableHead>
                  <TableHead className="w-[120px]">Action</TableHead>
                  <TableHead>Entry ID</TableHead>
                  <TableHead>Matched Entry</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 15 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    </TableRow>
                  ))
                ) : data?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-48 text-center text-muted-foreground font-mono">
                      No validation logs found.
                    </TableCell>
                  </TableRow>
                ) : (
                  data?.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-muted-foreground text-xs font-mono whitespace-nowrap">
                        {format(new Date(log.createdAt), "yyyy-MM-dd HH:mm:ss")}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`
                          ${log.action === 'accepted' ? 'border-primary text-primary bg-primary/10' : ''}
                          ${log.action === 'rejected' ? 'border-destructive text-destructive bg-destructive/10' : ''}
                          ${log.action === 'reclassified' ? 'border-warning text-warning bg-warning/10' : ''}
                        `}>
                          {log.action === 'accepted' && <ShieldCheck className="h-3 w-3 mr-1" />}
                          {log.action === 'rejected' && <ServerCrash className="h-3 w-3 mr-1" />}
                          {log.action === 'reclassified' && <AlertTriangle className="h-3 w-3 mr-1" />}
                          {log.action.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono">
                        <Link href={`/entries/${log.entryId}`} className="text-primary hover:underline flex items-center gap-1">
                          #{log.entryId}
                        </Link>
                      </TableCell>
                      <TableCell className="font-mono">
                        {log.matchedEntryId ? (
                          <Link href={`/entries/${log.matchedEntryId}`} className="text-muted-foreground hover:text-primary hover:underline flex items-center gap-1">
                            #{log.matchedEntryId}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground/50">-</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {log.similarityScore > 0 ? (
                          <span className={log.similarityScore > 0.9 ? 'text-destructive font-bold' : ''}>
                            {(log.similarityScore * 100).toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-muted-foreground/50">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate" title={log.reason || undefined}>
                        {log.reason || <span className="text-muted-foreground/50">-</span>}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {data && (
            <div className="p-4 border-t bg-muted/30 text-sm text-muted-foreground font-mono flex justify-between items-center">
              <span>Showing {data.length} latest validation events</span>
            </div>
          )}
        </div>
      </div>
    </Shell>
  )
}
