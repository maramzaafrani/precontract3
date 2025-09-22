import { ConfigurationTabs } from "@/components/configuration/configuration-tabs"

export default function ConfigurationPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="container mx-auto py-4">
          <h1 className="text-2xl font-bold">Configuration</h1>
        </div>
      </header>
      <main className="container mx-auto py-8">
        <ConfigurationTabs />
      </main>
    </div>
  )
}
