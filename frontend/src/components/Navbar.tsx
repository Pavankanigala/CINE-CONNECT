import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  Building2,
  Clapperboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, unreadNotifications, unreadMessages, notifications, logout, markAllNotificationsRead } =
    useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-gold-400' : 'text-zinc-300 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-obsidian/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-black shadow-gold transition-transform group-hover:scale-105">
            <Clapperboard className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-lg font-bold tracking-wider text-white">
              CINE<span className="text-gold-400">CONNECT</span>
            </span>
            <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400">
              Film Talent Marketplace
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-7 md:flex">
          <NavLink to="/discover" className={navLinkClass}>
            <span className="flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5" /> Discover Talent
            </span>
          </NavLink>
          <NavLink to="/opportunities" className={navLinkClass}>
            <span className="flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5" /> Casting Calls
            </span>
          </NavLink>
          <NavLink to="/productions" className={navLinkClass}>
            <span className="flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" /> Productions
            </span>
          </NavLink>
          <NavLink to="/plans" className={navLinkClass}>
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Plans
            </span>
          </NavLink>
          {user && (
            <NavLink to="/messages" className={navLinkClass}>
              <span className="relative flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" /> Messages
                {unreadMessages > 0 && (
                  <span className="rounded-full bg-gold-500 px-1.5 py-0.5 text-[10px] font-bold text-black">
                    {unreadMessages}
                  </span>
                )}
              </span>
            </NavLink>
          )}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-300 transition hover:border-gold-500/40 hover:text-white"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-gold-500 text-[10px] font-bold text-black">
                      {unreadNotifications}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-white/10 bg-charcoal p-4 shadow-2xl">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-gold-400">
                        Notifications
                      </span>
                      <button
                        onClick={() => {
                          void markAllNotificationsRead();
                        }}
                        className="text-xs text-zinc-400 hover:text-white"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-64 space-y-2.5 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-zinc-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`cursor-pointer rounded-xl border p-2.5 transition ${
                              n.is_read
                                ? 'border-white/5 bg-white/[0.02]'
                                : 'border-gold-500/30 bg-gold-500/10'
                            }`}
                          >
                            <p className="text-xs font-semibold text-white">{n.title}</p>
                            <p className="mt-0.5 text-[11px] text-zinc-400">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="flex items-center gap-2 rounded-xl border border-gold-500/30 bg-gold-500/10 px-3.5 py-2 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20"
              >
                {user.role === 'admin' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <UserIcon className="h-4 w-4" />
                )}
                <span>
                  {user.role === 'admin'
                    ? 'Admin Console'
                    : user.role === 'recruiter'
                      ? 'Recruiter Studio'
                      : 'Talent Dashboard'}
                </span>
              </Link>

              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="rounded-lg border border-white/10 p-2 text-zinc-400 transition hover:border-red-500/40 hover:text-red-400"
                title="Sign Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-zinc-300 transition hover:text-white"
              >
                Sign In
              </Link>
              <Link to="/register" className="gold-button rounded-xl px-4 py-2 text-sm">
                Join CineConnect
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg border border-white/10 p-2 text-zinc-300 md:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-charcoal px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              to="/discover"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
            >
              Discover Talent
            </Link>
            <Link
              to="/opportunities"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
            >
              Casting Calls
            </Link>
            <Link
              to="/productions"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
            >
              Productions
            </Link>
            <Link
              to="/plans"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
            >
              Plans & Pricing
            </Link>
            {user ? (
              <>
                <Link
                  to="/messages"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/5"
                >
                  Messages {unreadMessages > 0 ? `(${unreadMessages})` : ''}
                </Link>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-gold-500/15 px-3 py-2 text-sm font-semibold text-gold-300"
                >
                  {user.role === 'admin' ? 'Admin Console' : 'My Dashboard'}
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate('/');
                  }}
                  className="rounded-lg border border-white/10 px-3 py-2 text-left text-sm text-red-400"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl border border-white/15 py-2.5 text-center text-sm text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="gold-button flex-1 rounded-xl py-2.5 text-center text-sm"
                >
                  Join Free
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
