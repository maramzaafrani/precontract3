"use client"

import Link from "next/link"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Card } from "@/components/ui/card"
import { SchoolsConfiguration } from "@/components/configuration/schools-configuration"
import { StudentsConfiguration } from "@/components/configuration/students-configuration"
import { GraduationCap, Users, Home } from "lucide-react"

export function ConfigurationTabs() {
  return (
    <Tabs defaultValue="schools" className="space-y-6">
      <TabsList className="grid w-full md:w-[600px] grid-cols-3">
        {/* Onglet Accueil */}
        <TabsTrigger value="home" asChild>
          <Link href="/" className="flex items-center justify-center gap-2">
            <Home className="h-4 w-4" />
            Accueil
          </Link>
        </TabsTrigger>

        {/* Onglet Écoles */}
        <TabsTrigger value="schools" className="flex items-center justify-center gap-2">
          <GraduationCap className="h-4 w-4" />
          Écoles
        </TabsTrigger>

        {/* Onglet Apprentis */}
        <TabsTrigger value="students" className="flex items-center justify-center gap-2">
          <Users className="h-4 w-4" />
          Apprentis
        </TabsTrigger>
      </TabsList>

      <Card>
        {/* Contenu Accueil (ici on peut mettre un message de bienvenue ou rien) */}
        

        {/* Contenu Écoles */}
        <TabsContent value="schools" className="p-6">
          <SchoolsConfiguration />
        </TabsContent>

        {/* Contenu Apprentis */}
        <TabsContent value="students" className="p-6">
          <StudentsConfiguration />
        </TabsContent>
      </Card>
    </Tabs>
  )
}
