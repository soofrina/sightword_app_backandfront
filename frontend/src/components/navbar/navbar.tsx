import NavbarButton from "@components/navbar/navbarButton";
import { Avatar, Box } from "@mui/material";
import { staffRoutes, studentRoutes } from "@constants/routes";

import avatar from "@assets/avatar.png";
import { useRecoilState, useRecoilValue, useResetRecoilState } from "recoil";
import themeAtom from "@recoil/theme/atom";
import { getTheme } from "@base/utility/theme";
import { userAtom } from "@recoil/user";
import { getAvatar } from "@base/utility/common";
import { Role } from "@base/type/user";
import { getSidebarWidth, sidebarCollapsedAtom } from "@recoil/sidebar";

interface NavbarTab {
  name: string;
  icon: string;
  to: string;
  end: boolean;
}

const teacherTabs: NavbarTab[] = [
  {
    name: "Home",
    icon: "home",
    to: staffRoutes.base,
    end: true,
  },
  {
    name: "Class",
    icon: "child_care",
    to: staffRoutes.class,
    end: false,
  },
  {
    name: "Organisation",
    icon: "people",
    to: staffRoutes.organisation,
    end: true,
  },
  {
    name: "Word Bank",
    icon: "class",
    to: staffRoutes.wordBank,
    end: true,
  },
];

const studentTabs: NavbarTab[] = [
  {
    name: "Home",
    icon: "home",
    to: studentRoutes.base,
    end: true,
  },
  {
    name: "Words",
    icon: "list",
    to: studentRoutes.words,
    end: true,
  },
];

interface SideNavbarProps {
  isTeacher?: boolean;
  className?: string;
}

const SideNavbar = ({ isTeacher = false, className = "" }: SideNavbarProps) => {
  const [theme, setTheme] = useRecoilState(themeAtom);
  const user = useRecoilValue(userAtom);
  const logoutUser = useResetRecoilState(userAtom);
  const [collapsed, setCollapsed] = useRecoilState(sidebarCollapsedAtom);

  const swapThemes = () => {
    const isLight = theme.palette?.mode === "light";
    const newMode = isLight ? "dark" : "light";
    const newTheme = getTheme(newMode);
    setTheme(newTheme);
  };
  const getUserName = () => {
    // priority of teacher, student, admin
    let roleName = user.roleNames.find((e) => e.role === "teacher");
    if (roleName && roleName.name) {
      return roleName.name;
    }
    roleName = user.roleNames.find((e) => e.role === "student");
    if (roleName && roleName.name) {
      return roleName.name;
    }

    return "Admin";
  };

  return (
    <Box
      sx={{
        backgroundColor: "primary.light",
        zIndex: 9999, // always on top
        width: `${getSidebarWidth(collapsed)}px`,
        transition: "width 0.2s ease",
      }}
      className={`flex flex-col h-screen select-none fixed overflow-hidden ${className}`}
    >
      <div
        className={`flex ${
          collapsed ? "justify-center" : "justify-end pr-3"
        } pt-3`}
      >
        <button
          type='button'
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? "Show menu names" : "Show icons only"}
          aria-label={collapsed ? "Expand menu" : "Collapse menu"}
          className='flex items-center justify-center rounded-lg p-1 text-sublineText hover:bg-selected/20'
        >
          <span className='material-icons'>
            {collapsed ? "chevron_right" : "chevron_left"}
          </span>
        </button>
      </div>
      <div
        className={`flex flex-col justify-center items-center ${
          collapsed ? "h-20" : "h-32"
        }`}
        title={collapsed ? getUserName() : undefined}
      >
        <Avatar
          className={collapsed ? "w-10 h-10" : "w-16 h-16 mb-2"}
          src={getAvatar(getUserName())}
        />
        {!collapsed && <p>{getUserName()}</p>}
      </div>
      <hr className={collapsed ? "mx-3" : "ml-12 w-36"} />
      <div className={`grow py-4 ${collapsed ? "px-2" : "px-3"}`}>
        <ul className='space-y-2'>
          {isTeacher &&
            teacherTabs.map((tab) => (
              <NavbarButton
                key={tab.name}
                to={tab.to}
                icon={tab.icon}
                name={tab.name}
                end={tab.end}
                collapsed={collapsed}
              />
            ))}
          {!isTeacher &&
            studentTabs.map((tab) => (
              <NavbarButton
                key={tab.name}
                to={tab.to}
                icon={tab.icon}
                name={tab.name}
                end={tab.end}
                collapsed={collapsed}
              />
            ))}
        </ul>
      </div>
      <div className={`h-40 ${collapsed ? "px-2" : "px-3"}`}>
        <hr className={collapsed ? "mx-1 mb-7" : "ml-12 w-36 mb-7"} />
        <ul className='space-y-2'>
          {!isTeacher && (
            <NavbarButton
              to={studentRoutes.settings}
              icon='settings'
              name='Settings'
              collapsed={collapsed}
            />
          )}
          {/* {isTeacher && (
            <NavbarButton
              onClick={swapThemes}
              icon={`${
                theme.palette?.mode === "light" ? "toggle_off" : "toggle_on"
              }`}
              name={`${
                theme.palette?.mode === "light" ? "Light Mode" : "Dark Mode"
              }`}
            />
          )} */}
          <NavbarButton
            onClick={() => logoutUser()}
            icon='logout'
            name='Log out'
            collapsed={collapsed}
          />
        </ul>
      </div>
    </Box>
  );
};

export default SideNavbar;
