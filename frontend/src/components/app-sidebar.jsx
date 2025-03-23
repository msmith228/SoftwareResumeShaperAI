import * as React from "react"
import {
  GalleryVerticalEnd,
  FilePen,
  FileUser,
  LayoutDashboard,
  Settings2,
} from "lucide-react"
import { NavMain } from "@/components/nav-main"
import { TeamSwitcher } from "@/components/team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar"

// This is sample data.
const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  teams: [
    {
      name: "Acme Inc",
      logo: GalleryVerticalEnd,
      plan: "Enterprise",
    },
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "#",
      icon: LayoutDashboard,
      isActive: true,
    },
    {
      title: "Resume Builder",
      url: "#",
      icon: FileUser,
      items: [
        {
          title: "Resumes",
          url: "#",
        },
        {
          title: "Create New Resume",
          url: "#",
        },
      ],
    },
    {
      title: "Cover Letter Builder",
      url: "#",
      icon: FilePen,
      items: [
        {
          title: "Cover Letters",
          url: "#",
        },
        {
          title: "Create New Letter",
          url: "#",
        },
      ],
    },
    {
      title: "Settings",
      url: "#",
      icon: Settings2,
    },
  ]
}

export function AppSidebar({ onSectionChange, ...props
}) {

  return (
    (<Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="bg-white">
      <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent className="bg-white">
        <NavMain items={data.navMain} onSectionChange={onSectionChange}/>
        {/* <NavProjects projects={data.projects} /> */}
      </SidebarContent>
      {/* <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter> */}
      <SidebarRail />
    </Sidebar>)
  );
}
