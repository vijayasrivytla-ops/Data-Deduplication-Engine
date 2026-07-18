import * as React from "react"
import { Link, useRoute } from "wouter"
import { format } from "date-fns"
import { useQueryClient } from "@tanstack/react-query"
import { 
  useGetEntry, 
  getGetEntryQueryKey, 
  useGetEntryMatches, 
  useClassifyEntry, 
  useDeleteEntry,
  getGetEntryMatchesQueryKey,
  getListEntriesQueryKey
} from "@workspace/api-client-react"
import { Shell } from "@/components/layout/shell"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { 
  ArrowLeft, 
  Clock, 
  Hash, 
  Tag, 
  Database, 
  AlertTriangle, 
  CheckCircle2, 
  Trash2,
  GitMerge,
  Loader2
} from "lucide-react"

export default function EntryDetail() {
  const [, params] = useRoute("/entries/:id")
  const id = Number(params?.id)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: entry, isLoading: entryLoading } = useGetEntry(id, {
    query: {
      enabled: !!id && !isNaN(id),
      queryKey: getGetEntryQueryKey(id)
    }
  })

  const { data: matches, isLoading: matchesLoading } = useGetEntryMatches(id, {
    query: {
      enabled: !!id && !isNaN(id) && !!entry && entry.status !== 'unique',
      queryKey: getGetEntryMatchesQueryKey(id)
    }
  })

  const classifyEntry = useClassifyEntry()
  const deleteEntry = useDeleteEntry()

  const handleClassify = (status: 'unique' | 'false_positive') => {
    classifyEntry.mutate({ id, data: { status, reason: `Manually marked as ${status}` } }, {
      onSuccess: (updatedEntry) => {
        toast({
          title: "Entry Reclassified",
          description: `Entry #${id} is now marked as ${status.replace('_', ' ')}.`,
        })
        queryClient.setQueryData(getGetEntryQueryKey(id), updatedEntry)
        queryClient.invalidateQueries({ queryKey: getListEntriesQueryKey() })
      },
      onError: (err: any) => {
        toast({
          title: "Reclassification Failed",
          description: err?.error || "Could not reclassify the entry.",
          variant: "destructive"
        })
      }
    })
  }

  const handleDelete = () => {
    if (!window.confirm("Are you sure you want to permanently delete this entry?")) return

    deleteEntry.mutate({ id }, {
      onSuccess: () => {
        toast({
          title: "Entry Deleted",
          description: `Entry #${id} has been permanently removed.`,
        })
        window.history.back() // Go back to the list
      },
      onError: (err: any) => {
        toast({
          title: "Deletion Failed",
          description: err?.error || "Could not delete the entry.",
          variant: "destructive"
        })
      }
    })
  }

  if (entryLoading) {
    return (
      <Shell>
        <div className="p-8 space-y-6">
          <Skeleton className="h-10 w-48" />
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              <Skeleton className="h-[400px] w-full" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-[200px] w-full" />
              <Skeleton className="h-[200px] w-full" />
            </div>
          </div>
        </div>
      </Shell>
    )
  }

  if (!entry) {
    return (
      <Shell>
        <div className="p-8 text-center mt-20">
          <h2 className="text-2xl font-bold">Entry Not Found</h2>
          <p className="text-muted-foreground mt-2">The record you're looking for doesn't exist or has been deleted.</p>
          <Button asChild className="mt-6">
            <Link href="/entries">Return to Entries</Link>
          </Button>
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="flex-1 overflow-auto p-8">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild className="h-8 w-8">
              <Link href="/entries"><ArrowLeft className="h-4 w-4" /></Link>
            </Button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">Entry #{entry.id}</h1>
                <Badge variant={entry.status as any} className="text-sm px-3 py-1">
                  {entry.status.replace('_', ' ')}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {entry.status === 'redundant' && (
              <Button 
                variant="outline" 
                className="bg-warning/10 text-warning hover:bg-warning/20 border-warning/20"
                onClick={() => handleClassify('false_positive')}
                disabled={classifyEntry.isPending}
              >
                {classifyEntry.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <AlertTriangle className="h-4 w-4 mr-2" />}
                Mark False Positive
              </Button>
            )}
            
            {(entry.status === 'false_positive' || entry.status === 'redundant') && (
              <Button 
                variant="outline"
                className="bg-primary/10 text-primary hover:bg-primary/20 border-primary/20"
                onClick={() => handleClassify('unique')}
                disabled={classifyEntry.isPending}
              >
                {classifyEntry.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                Restore as Unique
              </Button>
            )}

            <Button 
              variant="destructive" 
              onClick={handleDelete}
              disabled={deleteEntry.isPending}
            >
              {deleteEntry.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
              Purge Record
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card className="shadow-md">
              <CardHeader className="bg-muted/30 border-b pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Database className="h-5 w-5 text-primary" />
                  Raw Data Payload
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="bg-background/50 p-6 font-mono text-sm whitespace-pre-wrap break-all">
                  {entry.content}
                </div>
              </CardContent>
            </Card>

            {(entry.status === 'redundant' || entry.status === 'false_positive') && entry.matchedEntryId && (
              <Card className={entry.status === 'redundant' ? 'border-destructive/50' : 'border-warning/50'}>
                <CardHeader className="bg-muted/30 border-b pb-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <GitMerge className="h-5 w-5" />
                    Matched Against Entry #{entry.matchedEntryId}
                  </CardTitle>
                  <CardDescription>
                    This record was flagged due to high similarity with an existing entry.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  {matchesLoading ? (
                    <div className="p-6">
                      <Skeleton className="h-20 w-full" />
                    </div>
                  ) : matches && matches.length > 0 ? (
                    <div className="divide-y">
                      {matches.map(match => (
                        <div key={match.id} className="p-6">
                          <div className="flex justify-between items-center mb-3">
                            <Badge variant="outline" className="font-mono">ID: {match.id}</Badge>
                            <Button variant="link" size="sm" asChild>
                              <Link href={`/entries/${match.id}`}>View Reference Record</Link>
                            </Button>
                          </div>
                          <div className="bg-muted/50 p-4 rounded-md font-mono text-sm opacity-80 whitespace-pre-wrap break-all">
                            {match.content}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-muted-foreground font-mono text-sm">
                      Original matched entry is no longer available.
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader className="bg-muted/30 border-b pb-4">
                <CardTitle className="text-lg">Metadata</CardTitle>
              </CardHeader>
              <CardContent className="p-6 grid gap-4">
                <div className="grid grid-cols-3 gap-2 items-center">
                  <span className="text-muted-foreground text-sm font-mono flex items-center gap-2 col-span-1">
                    <Hash className="h-4 w-4" /> Hash
                  </span>
                  <span className="font-mono text-xs truncate col-span-2 text-right bg-muted/50 p-1.5 rounded" title={entry.contentHash}>
                    {entry.contentHash.substring(0, 16)}...
                  </span>
                </div>
                
                <div className="grid grid-cols-3 gap-2 items-center">
                  <span className="text-muted-foreground text-sm font-mono flex items-center gap-2 col-span-1">
                    <Tag className="h-4 w-4" /> Category
                  </span>
                  <span className="font-mono text-sm col-span-2 text-right">
                    <Badge variant="outline">{entry.category}</Badge>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 items-center">
                  <span className="text-muted-foreground text-sm font-mono flex items-center gap-2 col-span-1">
                    <Database className="h-4 w-4" /> Source
                  </span>
                  <span className="font-mono text-sm col-span-2 text-right">
                    {entry.source}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 items-center">
                  <span className="text-muted-foreground text-sm font-mono flex items-center gap-2 col-span-1">
                    <Clock className="h-4 w-4" /> Ingested
                  </span>
                  <span className="font-mono text-xs col-span-2 text-right">
                    {format(new Date(entry.createdAt), "MMM d, yyyy HH:mm:ss")}
                  </span>
                </div>
              </CardContent>
            </Card>

            {(entry.similarityScore !== null && entry.similarityScore !== undefined) && (
              <Card>
                <CardHeader className="bg-muted/30 border-b pb-4">
                  <CardTitle className="text-lg">Analysis</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-muted-foreground text-sm font-mono">Similarity Score</span>
                    <span className="font-bold font-mono text-xl">
                      {(entry.similarityScore * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div 
                      className={`h-full ${entry.similarityScore > 0.8 ? 'bg-destructive' : entry.similarityScore > 0.5 ? 'bg-warning' : 'bg-primary'}`} 
                      style={{ width: `${Math.min(100, Math.max(0, entry.similarityScore * 100))}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-3 font-mono">
                    Score indicates lexical and semantic overlap with the closest existing record at time of ingestion.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Shell>
  )
}
