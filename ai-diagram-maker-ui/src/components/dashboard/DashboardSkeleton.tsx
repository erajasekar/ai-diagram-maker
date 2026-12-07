import { Skeleton } from '@/components/ui/skeleton'
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarInset,
} from '@/components/ui/sidebar'

export function DashboardSkeleton() {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full pt-8 [&_[data-slot=sidebar-container]]:top-[calc(3rem+var(--sunset-banner-height,0px))] [&_[data-slot=sidebar-container]]:h-[calc(100vh-3rem-var(--sunset-banner-height,0px))]">
        <Sidebar>
          <SidebarHeader className="border-b p-4">
            <div className="flex items-center gap-2">
              <Skeleton className="w-8 h-8 rounded-lg" />
              <Skeleton className="h-5 w-32" />
            </div>
          </SidebarHeader>
          
          <SidebarContent>
            {/* Recent Section */}
            <SidebarGroup>
              <SidebarGroupLabel>
                <Skeleton className="h-4 w-20" />
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <div className="flex items-center gap-2 p-2">
                      <Skeleton className="w-4 h-4" />
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-3 w-4 ml-auto" />
                    </div>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            {/* Workspaces Section */}
            <SidebarGroup>
              <SidebarGroupLabel>
                <Skeleton className="h-4 w-20" />
                <Skeleton className="w-6 h-6 ml-auto" />
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {Array.from({ length: 3 }).map((_, i) => (
                    <SidebarMenuItem key={i}>
                      <div className="flex items-center gap-2 p-2">
                        <Skeleton className="w-4 h-4" />
                        <Skeleton className="h-4 flex-1" />
                        <Skeleton className="h-3 w-4" />
                      </div>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        <SidebarInset>
          {/* Header */}
          <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
            <Skeleton className="w-7 h-7" />
            <div className="flex-1 flex items-center gap-4">
              <Skeleton className="h-9 flex-1 max-w-md" />
              <Skeleton className="h-9 w-32" />
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-6">
            <div className="mb-6">
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-5 w-32" />
            </div>

            {/* Diagrams Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="border rounded-xl p-6 space-y-4">
                  <div className="flex items-start justify-between">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="w-8 h-8" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-1">
                      <Skeleton className="w-3 h-3" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Skeleton className="w-3 h-3" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                  </div>
                  <Skeleton className="h-9 w-full" />
                </div>
              ))}
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}
