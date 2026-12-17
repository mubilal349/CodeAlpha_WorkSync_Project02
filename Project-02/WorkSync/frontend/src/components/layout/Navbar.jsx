import { Bell, Menu, Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

function Navbar({ onMenuClick }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-base font-bold text-primary-foreground">
            W
          </div>

          <div>
            <h1 className="text-base font-bold tracking-tight text-foreground">
              WorkSync
            </h1>
            <p className="hidden text-[10px] text-muted-foreground sm:block">
              Better teamwork, together.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          title="Toggle theme"
          className="rounded-xl p-2.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <button
          type="button"
          aria-label="Notifications"
          title="Notifications"
          className="relative rounded-xl p-2.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <Bell size={19} />
        </button>

        <div className="ml-1 flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
          U
        </div>
      </div>
    </header>
  );
}

export default Navbar;
