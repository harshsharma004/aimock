/**
 * components/Navbar.jsx — Fixed top navigation bar
 *
 * Shows the brand logo and navigation links.
 * Uses NavLink from react-router-dom so the active route gets styled.
 */

import React from "react";
import { NavLink } from "react-router-dom";

function Navbar() {
  return (
    <nav className="navbar">
      {/* Brand / Logo */}
      <NavLink to="/" className="navbar-brand">
        <span className="brand-icon">🤖</span>
        <span className="brand-text">AiMock</span>
      </NavLink>

      {/* Navigation Links */}
      <ul className="navbar-links">
        <li>
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Home
          </NavLink>
        </li>
        <li>
          <NavLink
            to="/dashboard"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            📊 Dashboard
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}

export default Navbar;
