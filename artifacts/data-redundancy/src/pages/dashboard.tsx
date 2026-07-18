import * as React from "react"
import { Link } from "wouter"
import { useGetStats, useGetRecentActivity } from "@workspace/api-client-react"
import { Shell } from "@/components/layout/shell"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CategoryBreakdownChart } from "@/components/dashboard/category-chart"
import { Database, Copy, AlertTriangle, ArrowRight, ShieldCheck, ServerCrash } from "lucide-react"
import { Badge } from "@/components/ui/badge"

function StatCard({ 
  title, 
  value, 
  icon: Icon, 
  description,
  isLoading 
}: { 
  title: string; 
  value?: string | number; 
  icon: React.ElementType; 
  description?: string;
  isLoading?: boolean;
}) {
  return (
    <Card className="bg-card/50 backdrop-blur-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium font-mono text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-7 w-20" />
        ) : (
          <div className="text-2xl font-bold tracking-tight">{value}</div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground mt-1 font-mono">
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function RecentActivityFeed() {
  const { data, isLoading } = useGetRecentActivity({ limit: 5 })

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    )
  }

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground font-mono text-sm border border-dashed rounded-md">
        No recent validation activity
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {data.map((log) => (
        <div key={log.id} className="flex items-center justify-between p-3 rounded-md border border-border/50 bg-background/50">
          <div className="flex items-center gap-3">
            {log.action === 'accepted' ? (
              <ShieldCheck className="h-5 w-5 text-primary" />
            ) : log.action === 'rejected' ? (
              <ServerCrash className="h-5 w-5 text-destructive" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-warning" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Entry #{log.entryId}</span>
                <Badge variant="outline" className="text-[10px]">
                  {log.action.toUpperCase()}
                </Badge>
              </div>
              <div className="text-xs text-muted-foreground font-mono mt-1">
                {new Date(log.createdAt).toLocaleString()}
                {log.similarityScore > 0 && ` • Score: ${(log.similarityScore * 100).toFixed(1)}%`}
              </div>
            </div>
          </div>
          <Link href={`/entries/${log.entryId}`} className="text-xs font-mono text-primary hover:underline flex items-center gap-1">
            View <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetStats()

  return (
    <Shell>
      <div className="flex-1 overflow-auto p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Mission Control</h1>
            <p className="text-muted-foreground mt-1 font-mono text-sm">Real-time data quality overview</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <StatCard 
            title="Total Entries" 
            value={stats?.totalEntries} 
            icon={Database} 
            isLoading={statsLoading}
            description="Total database records"
          />
          <StatCard 
            title="Unique" 
            value={stats?.uniqueEntries} 
            icon={ShieldCheck} 
            isLoading={statsLoading}
            description="Clean data records"
          />
          <StatCard 
            title="Redundant (Blocked)" 
            value={stats?.redundantEntries} 
            icon={Copy} 
            isLoading={statsLoading}
            description={`${stats ? (stats.redundancyRate * 100).toFixed(1) : 0}% block rate`}
          />
          <StatCard 
            title="False Positives" 
            value={stats?.falsePositives} 
            icon={AlertTriangle} 
            isLoading={statsLoading}
            description="Manually overridden"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Category Breakdown</CardTitle>
              <CardDescription className="font-mono text-xs">Distribution of entries across categories</CardDescription>
            </CardHeader>
            <CardContent>
              <CategoryBreakdownChart />
            </CardContent>
          </Card>
          
          <Card className="col-span-3 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription className="font-mono text-xs">Latest validation logs</CardDescription>
            </CardHeader>
            <CardContent>
              <RecentActivityFeed />
            </CardContent>
          </Card>
        </div>
      </div>
    </Shell>
  )
}
