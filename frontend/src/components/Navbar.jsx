import {
  Link,
  NavLink,
} from "react-router-dom";

import {
  useAuth,
} from "../context/AuthContext";

import {
  useNavigate,
} from "react-router-dom";

function Navbar() {
  const {
    isAuthenticated,
    logout,
  } = useAuth();

  const navigate =
    useNavigate();

  return (
    <nav className="bg-white border-b">
      <div className="max-w-6xl mx-auto px-5 py-4 flex justify-between items-center">

        <Link
          to="/"
          className="text-xl font-bold text-blue-600"
        >
          UoM Lost & Found
        </Link>

        <div className="flex gap-5 items-center">

          <NavLink to="/">
            Home
          </NavLink>

          {!isAuthenticated && (
            <>
              <NavLink to="/login">
                Login
              </NavLink>

              <NavLink to="/register">
                Register
              </NavLink>
            </>
          )}

          {isAuthenticated && (
            <>
              <NavLink
                to="/create-item"
              >
                Create Item
              </NavLink>

              <button
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                className="text-red-600"
              >
                Logout
              </button>
            </>
          )}

        </div>
      </div>
    </nav>
  );
}

export default Navbar;