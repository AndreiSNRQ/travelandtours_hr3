import {
  Car,
  Command,
  LifeBuoy,
  PieChartIcon,
  Send,
  WrenchIcon,
  BookOpenCheckIcon,
  Gauge,
  ChartSpline,
  User,
  TagsIcon,
  HistoryIcon,
  LogsIcon,
  CirclePoundSterlingIcon,
  ClockIcon,
  FileIcon,
  FileCheckIcon,
  CalendarPlusIcon,
  CalendarCheckIcon,
  DoorOpenIcon,
  DollarSignIcon,
  FileClockIcon,
  FolderClockIcon,
  ChartAreaIcon,
  FolderOpenDotIcon,
  UserRoundMinusIcon,
  BrainIcon,
  SettingsIcon
} from "lucide-react"
import { Link } from "react-router"
import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

import { Skeleton } from '@/components/ui/skeleton'

import AuthContext from "../context/AuthProvider"
import { useContext, useMemo } from "react"

import logo from '@/assets/joli_cropped.png'

const data = {

    hr3AdminNav: [
    {
      NavGroup: {
        NavLabel: 'Analytics',
        NavItems: [
          {
            title: "Dashboard",
            url: '/',
            icon: ChartAreaIcon,
          },
        ],
      }
    },
    {
      NavGroup: {
        NavLabel: 'Employees',
        NavItems: [
          {
            title: "Employees",
            url: '/employees',
            icon: User,
          },
        ],
      }
    },
    {
      NavGroup: {
        NavLabel: 'Time and Attendance System',
        NavItems: [
          {
            title: "Time and Attendance",
            url: '/attendance',
            icon: ClockIcon,
          },
          {
            title: "AI Attendance Report",
            url: '/attendance report',
            icon: BrainIcon,
          },
        ],
      }
    },
    {
      NavGroup: {
        NavLabel: 'Timesheet Management',
        NavItems: [
          {
            title: "Timesheet Approval",
            url: '/timesheet',
            icon: FileClockIcon,
          },
          {
            title: "Employees Timesheet",
            url: '/approvedtimesheet',
            icon: FolderClockIcon,
          },
          {
            title: "Timesheet Requests",
            url: '/timesheetrequest',
            icon: FileIcon,
          },
          // {
          //   title: "Requests Timesheet",
          //   url: '/requesttimesheet',
          //   icon: FileIcon,
          // },          
        ],
      }
    },
    {
      NavGroup: {
        NavLabel: 'Shift and Schedule Management',
        NavItems: [
          {
            title: "Shift and Schedule",
            url: '/shift',
            icon: CalendarPlusIcon,
          },
        ],
      }
    },
        {
      NavGroup: {
        NavLabel: 'Leave Management',
        NavItems: [
          {
            title: "Leave Management",
            url: '/leave',
            icon: UserRoundMinusIcon,
          },
          // {
          //   title: "Leave Policy Configuration",
          //   url: '/leavepolicy',
          //   icon: WrenchIcon,
          // },
        ],
      }
    },
    {
      NavGroup: {
        NavLabel: 'Claims and Reimbursements',
        NavItems: [
          {
            title: "Claims and Reimbursements",
            url: '/claims',
            icon: CirclePoundSterlingIcon,
          },
          // {
          //   title: "Claims Policy Configuration",
          //   url: '/claimspolicy',
          //   icon: WrenchIcon,
          // },
          {
            title: "Reimbursements",
            url: '/reimbursements',
            icon: DollarSignIcon
          },
        ],
      }
    }
  ],

  navSecondary: [
    {
      title: "Settings",
      url: "/settings",
      icon: SettingsIcon,
    },
  ],
  
}

export function AppSidebar({...props}) {
  const { auth, logout, loading } = useContext(AuthContext)
  const user = {
    name: auth?.name,
    role: auth?.role,
    avatar: null,
    email: auth?.email
  }

  // Filter navigation items based on user role
  const filteredNav = useMemo(() => {
    if (!auth) return data.hr3AdminNav;
    
    // Check if user can view audit logs (only HR4 Admin and Super Admin)
    const canViewAuditLogs = auth.role === 'HR4 Admin' || auth.role === 'Super Admin';
    
    return data.hr3AdminNav.filter(group => {
      // Filter out System Administration group if user cannot view audit logs
      if (group.NavGroup?.NavLabel === 'System Administration' && !canViewAuditLogs) {
        return false;
      }
      return true;
    });
  }, [auth]);

  return (
    <Sidebar collapsible="icon" {...props} className="rounded-md">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>            
            <Link to="/" className="flex justify-center">
              <img src={logo} className="h-10  object-scale-down" alt=""/>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="flex flex-col gap-2">
        
        {loading ? (
            // Skeleton Placeholder while loading
            <div className="flex flex-col gap-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <>
            
              <NavMain data={filteredNav}/>
              
            </>
          )
          
        }
      </SidebarContent>
      <SidebarFooter className="flex justify-center items-center">
        {loading ? 
          (<Skeleton className="w-full h-full"/>) : (<NavUser user={user} logout={logout} />)
        }
      </SidebarFooter>
    </Sidebar>
  );
}