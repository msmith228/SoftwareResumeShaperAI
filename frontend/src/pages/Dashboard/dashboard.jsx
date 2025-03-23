import React, { useEffect, useState } from "react";
import { auth } from "../../firebase";
import { useNavigate } from "react-router-dom";
import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { NavUser } from "@/components/nav-user"
import Dash from "@/components/DashboardSections/Dash";
import ResumeBuilder from "@/components/DashboardSections/ResumeBuilder";
import CoverLetter from "@/components/DashboardSections/CoverLetter";
import CreateResume from "@/components/DashboardSections/CreateResume";
import { Minus } from "lucide-react";
import Settings from "@/components/DashboardSections/Settings";
import CreateCover from "@/components/DashboardSections/CreateCover";

function DashContent() {
  return (
    <div>
      <Dash />
    </div>
  )
}

function ResumeBuilderContent({ setActiveSection }) { 
  return (
   <div>
      <ResumeBuilder setActiveSection={setActiveSection} />
   </div>
  );
}


function CreateResumeContent() {
  return (
    <div>
      <CreateResume />
    </div>
  )
}

function CoverBuilderContent({ setActiveSection }) {
  return (
    <div>
      <CoverLetter setActiveSection={setActiveSection} />
    </div>
  );
}

function SettingsContent() {
  return (
    <div>
      <Settings />
    </div>
  )
}

function CreateCoverContent() {
  return (
    <div>
      <CreateCover />
    </div>
  )
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("Dashboard");
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Listen for authentication state changes
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      if (currentUser) {
        setUser({
          name: currentUser.displayName || "User",
          email: currentUser.email,
          avatar: currentUser.photoURL || "/avatars/default.jpg",
        });
      } else {
        setUser(null);
        navigate("/login"); // Redirect to login if no user is found
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const logout = () => {
    auth.signOut();
    navigate("/");
  };

   // Conditionally render the main content based on the activeSection.
  let mainContent;
  switch (activeSection) {
    case "Dashboard":
      mainContent = <DashContent />;
      break;
      case "Resume Builder":
        case "Resumes":
          mainContent = <ResumeBuilderContent setActiveSection={setActiveSection} />; // Pass setActiveSection
          break;        
        case "Create New Resume":
          mainContent = <CreateResumeContent />; 
          break;
          case "Cover Letter Builder":
            case "Cover Letters":
              mainContent = <CoverBuilderContent setActiveSection={setActiveSection} />;
              break;
            
    case "Create New Letter":
      mainContent = <CreateCoverContent />;
      break;
      case "Settings":
        mainContent = <Settings email={user?.email} />; // Pass user.email properly
        break;
    default:
      mainContent = <DashContent />;
  }

  let parentItem;
  let subItem;

  // If your activeSection is "Resumes" or "Create New Resume", treat "Resume Builder" as the parent.
  if (activeSection === "Resumes" || activeSection === "Create New Resume") {
    parentItem = "Resume Builder";
    subItem = activeSection;
  } 
  else if ( activeSection === "Cover Letters" || activeSection === "Create New Letter") {
    parentItem = "Cover Letter Builder";
    subItem = activeSection;
  } 
  else {
    // For Dashboard, Settings, etc. - no second level
    parentItem = activeSection;
    subItem = null;
  }


  return (
    <SidebarProvider>
    <AppSidebar onSectionChange={setActiveSection} activeSection={activeSection}/>


    <SidebarInset>
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 transition-[width,height] ease-linear group-has-[[data-collapsible=icon]]/sidebar-wrapper:h-12">
        <div className="flex items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1 text-primary" />
          <Minus className="rotate-90 text-primary"/>
          {/* <Separator orientation="vertical" className="mr-2 h-4" /> */}
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block text-primary text-lg font-plight">
                <BreadcrumbLink>
                {parentItem}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-plight">{subItem}</BreadcrumbPage>
                </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <div className="px-4">
          {user && <NavUser user={user} onLogout={logout} />}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        {mainContent}
      </div>
    </SidebarInset>
  </SidebarProvider>
  );
};

export default Dashboard;
