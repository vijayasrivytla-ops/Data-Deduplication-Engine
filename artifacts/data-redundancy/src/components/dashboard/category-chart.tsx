import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts"
import { useGetCategoryBreakdown } from "@workspace/api-client-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export function CategoryBreakdownChart() {
  const { data, isLoading } = useGetCategoryBreakdown()

  if (isLoading) {
    return <Skeleton className="h-[350px] w-full" />
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[350px] items-center justify-center border border-dashed rounded-md text-muted-foreground font-mono text-sm">
        No category data available
      </div>
    )
  }

  // Format data for Recharts (stacked bar chart showing unique, redundant, false positive)
  return (
    <div className="h-[350px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis 
            dataKey="category" 
            stroke="hsl(var(--muted-foreground))" 
            fontSize={12} 
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))" 
            fontSize={12} 
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${value}`}
          />
          <Tooltip 
            cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
            contentStyle={{ 
              backgroundColor: 'hsl(var(--card))', 
              borderColor: 'hsl(var(--border))',
              color: 'hsl(var(--foreground))',
              fontFamily: 'var(--font-mono)'
            }}
          />
          <Bar dataKey="unique" name="Unique" stackId="a" fill="hsl(var(--primary))" />
          <Bar dataKey="redundant" name="Redundant" stackId="a" fill="hsl(var(--destructive))" />
          <Bar dataKey="false_positive" name="False Positive" stackId="a" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
