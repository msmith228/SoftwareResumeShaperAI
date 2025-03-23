"use client"

import { ChevronRight } from "lucide-react";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@/components/ui/sidebar";

export function NavMain({ items, onSectionChange, activeSection }) { // ✅ Accept activeSection
  return (
    <SidebarGroup>
      <SidebarMenu>
        {items.map((item) => {
          const isActive = activeSection === item.title; // ✅ Check if item is active

          return (
            <Collapsible
              key={item.title}
              asChild
              defaultOpen={item.isActive}
              className="group/collapsible"
            >
              <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton
                    tooltip={item.title}
                    className={`text-sm font-plight transition-all rounded-md 
                      ${
                        isActive
                          ? "bg-primary text-white" // ✅ Active styles
                          : "text-primary hover:bg-secondary"
                      }`}
                    onClick={() => onSectionChange(item.title)} // ✅ Update active section
                  >
                    {item.icon && <item.icon className="text-primary" />}
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </CollapsibleTrigger>

                {item.items && (
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.items.map((subItem) => (
                        <SidebarMenuSubItem key={subItem.title}>
                          <SidebarMenuSubButton asChild>
                            <button
                              className={`w-full text-left px-4 py-2 text-sm font-plight rounded-md
                                ${activeSection === subItem.title ? "bg-gray-300" : "hover:bg-gray-100"}`}
                              onClick={() => onSectionChange(subItem.title)}
                            >
                              {subItem.title}
                            </button>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                )}

              </SidebarMenuItem>
            </Collapsible>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
