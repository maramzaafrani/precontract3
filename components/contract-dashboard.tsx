"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { PreContractTable } from "@/components/precontract-table"

import { SendPreContractDialog } from "@/components/send-precontract-dialog"
import { Settings, FileText } from "lucide-react"
import Link from "next/link"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function ContractDashboard() {
  const [isPreContractDialogOpen, setIsPreContractDialogOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        
        <div className="flex gap-3">
          <Link href="/configuration">
            <Button variant="outline" className="gap-2">
              <Settings className="h-4 w-4" />
              Configuration
            </Button>
          </Link>
          <div className="flex gap-2">
            <Button onClick={() => setIsPreContractDialogOpen(true)} variant="outline" className="gap-2">
              <FileText className="h-4 w-4" />
              Créer fiche pré-contrat
            </Button>
            
          </div>
        </div>
      </div>

      <Tabs defaultValue="precontracts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="precontracts">Fiches de pré-contrat</TabsTrigger>
        </TabsList>
        
        <TabsContent value="precontracts">
          <PreContractTable refreshKey={refreshKey} />
        </TabsContent>
      </Tabs>

      <SendPreContractDialog 
        open={isPreContractDialogOpen} 
        onOpenChange={setIsPreContractDialogOpen}
        onCreate={handleRefresh}
      />
    </div>
  )
}
