import {
  Link,
  NavLink,
} from "react-router-dom";

function Navbar() {
  return (
    <nav className="bg-white border-b">
      <div className="max-w-6xl mx-auto px-5 py-4 flex justify-between items-center">

        <Link
          to="/"
          className="text-xl font-bold text-blue-600"
        >
          UoM Lost & Found
        </Link>

        <div className="flex gap-5">

          <NavLink to="/">
            Home
          </NavLink>

          <NavLink to="/login">
            Login
          </NavLink>

          <NavLink to="/register">
            Register
          </NavLink>

        </div>
      </div>
    </nav>
  );
}

export default Navbar;