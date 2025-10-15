import React from "react";
import { GoMoon } from "react-icons/go";
import { IoSunnyOutline } from "react-icons/io5";

const ThemeToggle = ({ theme, setTheme }) => {
  return (
    <button
      onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
      style={{
        height: 40,
        width: 40,
        cursor: "pointer",
        borderRadius: "50%",
        border: "none",
        background: theme === "dark" ? "#FFF" : "#0f1724",
        color: theme === "dark" ? "#111" : "#fff",
      }}
    >
      {theme === "dark" ? <IoSunnyOutline /> : <GoMoon />}
    </button>
  );
};

export default ThemeToggle;
