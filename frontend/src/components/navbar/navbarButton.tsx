import { NavLink } from "react-router-dom";

interface NavbarButtonProps {
  to?: string;
  icon: string;
  name: string;
  end?: boolean;
  collapsed?: boolean;
  onClick?: () => void;
}

const NavbarButton = ({
  to,
  icon,
  name,
  end = true,
  collapsed = false,
  onClick,
}: NavbarButtonProps) => {
  // When the sidebar is collapsed only the icon shows, centred, and the name
  // appears as a tooltip on hover.
  const layout = collapsed ? "justify-center p-2" : "p-2 pl-6";
  const label = collapsed ? null : <p className='ml-5'>{name}</p>;

  return (
    <li>
      {to && (
        <NavLink
          end={end}
          to={to}
          title={collapsed ? name : undefined}
          aria-label={name}
          className={({ isActive }) => `flex items-center ${layout}
        ${
          isActive
            ? "text-selected font-bold bg-selected/20"
            : "text-sublineText font-normal"
        }
                rounded-lg hover:bg-selected/20 hover:cursor-pointer`}
        >
          <span className='material-icons'>{icon}</span>
          {label}
        </NavLink>
      )}
      {!to && (
        <div
          onClick={onClick && onClick}
          title={collapsed ? name : undefined}
          aria-label={name}
          role='button'
          className={`flex items-center ${layout} rounded-lg text-sublineText font-normal hover:bg-selected/20 hover:cursor-pointer`}
        >
          <span className='material-icons'>{icon}</span>
          {label}
        </div>
      )}
    </li>
  );
};

export default NavbarButton;
