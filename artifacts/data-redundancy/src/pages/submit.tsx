import * as React from "react"
import { Shell } from "@/components/layout/shell"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { useSubmitEntry, useValidateEntry } from "@workspace/api-client-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ShieldAlert, ShieldCheck, Database, FileText, Link as LinkIcon, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Link, useLocation } from "wouter"

export default function SubmitData() {
  const [, setLocation] = useLocation()
  const { toast } = useToast()
  
  const [formData, setFormData] = React.useState({
    content: "",
    category: "",
    source: "manual-entry"
  })

  const validateEntry = useValidateEntry()
  const submitEntry = useSubmitEntry()

  const handleValidate = () => {
    if (!formData.content || !formData.category || !formData.source) {
      toast({
        title: "Missing fields",
        description: "Please fill out all fields before validating.",
        variant: "destructive"
      })
      return
    }

    validateEntry.mutate({ data: formData }, {
      onError: (err: any) => {
        toast({
          title: "Validation Error",
          description: err?.error || "An error occurred during validation.",
          variant: "destructive"
        })
      }
    })
  }

  const handleSubmit = () => {
    if (!formData.content || !formData.category || !formData.source) {
      toast({
        title: "Missing fields",
        description: "Please fill out all fields before submitting.",
        variant: "destructive"
      })
      return
    }

    submitEntry.mutate({ data: formData }, {
      onSuccess: (res) => {
        if (res.accepted) {
          toast({
            title: "Entry Accepted",
            description: "Data successfully committed to the database.",
          })
          setLocation(`/entries/${res.entry.id}`)
        } else {
          toast({
            title: "Entry Rejected",
            description: "Data was rejected as redundant.",
            variant: "destructive"
          })
        }
      },
      onError: (err: any) => {
        toast({
          title: "Submission Error",
          description: err?.error || "An error occurred during submission.",
          variant: "destructive"
        })
      }
    })
  }

  return (
    <Shell>
      <div className="flex-1 overflow-auto p-8 flex justify-center">
        <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 items-start">
          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">Submit Data</h1>
              <p className="text-muted-foreground mt-1 font-mono text-sm">Add new records to the cloudspace system</p>
            </div>

            <Card className="bg-card shadow-lg border-border">
              <CardHeader>
                <CardTitle>Data Entry Form</CardTitle>
                <CardDescription>All fields are required.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="content">Content Payload</Label>
                  <Textarea 
                    id="content" 
                    placeholder="Enter the raw data payload..." 
                    className="min-h-[200px] font-mono text-sm"
                    value={formData.content}
                    onChange={e => setFormData({ ...formData, content: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Input 
                      id="category" 
                      placeholder="e.g. user_profile" 
                      value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="source">Source System</Label>
                    <Input 
                      id="source" 
                      placeholder="e.g. crm_sync" 
                      value={formData.source}
                      onChange={e => setFormData({ ...formData, source: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex gap-4 border-t bg-muted/20 p-6">
                <Button 
                  variant="outline" 
                  className="flex-1" 
                  onClick={handleValidate}
                  disabled={validateEntry.isPending || submitEntry.isPending}
                >
                  {validateEntry.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Validate First
                </Button>
                <Button 
                  className="flex-1" 
                  onClick={handleSubmit}
                  disabled={validateEntry.isPending || submitEntry.isPending}
                >
                  {submitEntry.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Submit Entry
                </Button>
              </CardFooter>
            </Card>
          </div>

          <div className="space-y-6 md:sticky md:top-8">
            <Card className="bg-card/50 backdrop-blur-sm border-dashed">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  Live Validation Result
                </CardTitle>
                <CardDescription>Run validation to see redundancy analysis</CardDescription>
              </CardHeader>
              <CardContent>
                {!validateEntry.data && !validateEntry.isPending && (
                  <div className="text-center py-12 text-muted-foreground font-mono text-sm">
                    Awaiting validation request...
                  </div>
                )}
                
                {validateEntry.isPending && (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
                    <span className="font-mono text-sm animate-pulse">Computing semantic hash...</span>
                  </div>
                )}

                {validateEntry.data && !validateEntry.isPending && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className={`p-6 rounded-lg border flex flex-col items-center justify-center text-center space-y-3 ${
                      validateEntry.data.isRedundant 
                        ? 'bg-destructive/10 border-destructive/20 text-destructive' 
                        : 'bg-primary/10 border-primary/20 text-primary'
                    }`}>
                      {validateEntry.data.isRedundant ? (
                        <ShieldAlert className="h-12 w-12" />
                      ) : (
                        <ShieldCheck className="h-12 w-12" />
                      )}
                      <div>
                        <h3 className="font-bold text-lg">
                          {validateEntry.data.isRedundant ? 'Redundant Data Detected' : 'Data Appears Unique'}
                        </h3>
                        <p className="text-sm opacity-80 font-mono mt-1">
                          {validateEntry.data.details}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-4">
                      <div className="flex justify-between items-center p-3 rounded bg-muted/50 border">
                        <span className="text-sm text-muted-foreground font-medium">Similarity Score</span>
                        <Badge variant="outline" className="font-mono">
                          {(validateEntry.data.similarityScore * 100).toFixed(1)}%
                        </Badge>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 rounded bg-muted/50 border">
                        <span className="text-sm text-muted-foreground font-medium">Classification</span>
                        <Badge variant={validateEntry.data.classification as any}>
                          {validateEntry.data.classification.replace('_', ' ')}
                        </Badge>
                      </div>

                      {validateEntry.data.matchedEntry && (
                        <div className="p-4 rounded border bg-card space-y-3">
                          <div className="flex items-center gap-2 text-sm font-medium">
                            <LinkIcon className="h-4 w-4 text-muted-foreground" />
                            Matched Existing Entry
                          </div>
                          <div className="bg-muted p-3 rounded text-xs font-mono text-muted-foreground truncate">
                            {validateEntry.data.matchedEntry.content}
                          </div>
                          <Button variant="link" size="sm" className="px-0" asChild>
                            <Link href={`/entries/${validateEntry.data.matchedEntry.id}`}>
                              View Entry #{validateEntry.data.matchedEntry.id}
                            </Link>
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Shell>
  )
}

function Activity(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.48 12H2" />
    </svg>
  )
}
