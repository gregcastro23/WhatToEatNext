"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useRef, useState, type JSX } from "react";
import { Glyph } from "@/components/ui/alchm/Glyph";
import { PlanetaryChip } from "@/components/ui/alchm/PlanetaryChip";
import {
  NAV_IA,
  PRIMARY_KEYS,
  activePrimaryFromPathname,
  type NavRoute,
  type PrimaryKey,
} from "@/config/navigation";
import { Logo } from "./Logo";
import { OmnibarShell } from "./omnibar/OmnibarShell";
import { WalletUtilityStrip } from "./WalletUtilityStrip";

const NotificationBell = dynamic(() => import("./NotificationBell"), { ssr: false });
const MessagesBadge = dynamic(() => import("./MessagesBadge"), { ssr: false });
const GroceryCartButton = dynamic(
  () =>
    import("@/components/grocery-cart/GroceryCartButton").then(
      (m) => m.GroceryCartButton,
    ),
  { ssr: false },
);

const FEATURED_TILE: Record<PrimaryKey, {
  tag: string;
  title: string;
  sub: string;
  cta: string;
  glyph: "atom" | "mortar" | "ring" | "orbital" | "flask";
  href: string;
}> = {
  kitchen: {
    tag: "TONIGHT · CALIBRATED",
    title: "Your kitchen, calibrated",
    sub: "Open the kitchen to see tonight's resonances at a glance.",
    cta: "Open kitchen",
    glyph: "flask",
    href: "/",
  },
  discover: {
    tag: "FEATURED · LIVE SKY",
    title: "Tonight's elemental brief",
    sub: "Live elemental match across 2,901 ingredients and 184 cuisines.",
    cta: "Open discover",
    glyph: "atom",
    href: "/discover",
  },
  plan: {
    tag: "STARTER · YOUR PANTRY",
    title: "Plan the week",
    sub: "Week-long menus tuned to your transits with pantry-aware shopping.",
    cta: "Open planner",
    glyph: "mortar",
    href: "/menu-planner",
  },
  commensal: {
    tag: "INVITES · LIVE FEED",
    title: "Cook with others",
    sub: "Harmonize the table — up to 12 guests, natal charts auto-merged.",
    cta: "Open commensal",
    glyph: "ring",
    href: "/commensal",
  },
  kitchenLab: {
    tag: "PRACTITIONER · MEASURED",
    title: "The physics of a pan",
    sub: "Heat transfer, latent heat and medium boundaries — in SI units, with sources.",
    cta: "Open Kitchen Lab",
    glyph: "flask",
    href: "/kitchen-lab",
  },
  celestialLab: {
    tag: "PRACTITIONER · EPHEMERIS",
    title: "The mechanics of the sky",
    sub: "Free-body diagrams and live transits, kept separate from the alchm quantities they feed.",
    cta: "Open Celestial Lab",
    glyph: "orbital",
    href: "/celestial-lab",
  },
};

/**
 * Visual grouping for the mega-menu's left column. Routes not listed here
 * fall into a trailing "More" group, so adding a new entry to NAV_IA never
 * silently drops it from the panel.
 */
const MENU_GROUPS: Partial<
  Record<PrimaryKey, ReadonlyArray<{ label: string; paths: string[] }>>
> = {
  discover: [
    { label: "Browse", paths: ["/cuisines", "/ingredients", "/cooking-methods", "/sauces", "/restaurants"] },
    { label: "Cook", paths: ["/recipes", "/recipe-builder", "/recipe-generator"] },
  ],
  plan: [
    { label: "Calendar", paths: ["/menu-planner", "/cosmic-recipe"] },
    { label: "Day to day", paths: ["/pantry", "/grocery-cart", "/food-tracking"] },
  ],
  // Both labs group by COMPUTATIONAL SYSTEM, not by topic. The grouping is the
  // first place a user learns the two models are different things, so it has
  // to say so before they have clicked anything.
  kitchenLab: [
    { label: "Real physics", paths: ["/kitchen-lab/physics", "/kitchen-lab/simulator"] },
    { label: "Alchm model", paths: ["/kitchen-lab/alchm", "/kitchen-lab/experiments", "/kitchen-lab/lab-book", "/grimoire"] },
  ],
  celestialLab: [
    { label: "Real mechanics", paths: ["/celestial-lab/mechanics", "/celestial-lab/current-chart", "/celestial-lab/standing-chart"] },
    { label: "Alchm model", paths: ["/celestial-lab/alchm", "/vessel"] },
  ],
};

/**
 * Account-menu destinations, shown above the sign-out control. Kept short on
 * purpose — this menu exists so signing out is reachable from every route,
 * not as a second home for the full profile IA.
 */
const ACCOUNT_LINKS: ReadonlyArray<{
  href: string;
  label: string;
  glyph: "user" | "settings" | "diamond" | "shield" | "ring";
}> = [
  { href: "/profile", label: "Profile", glyph: "user" },
  { href: "/vessel", label: "Vessel", glyph: "diamond" },
  { href: "/account", label: "Wallet & Account", glyph: "ring" },
  { href: "/profile/preferences", label: "Preferences", glyph: "settings" },
  { href: "/profile/security", label: "Account & sessions", glyph: "shield" },
];

export interface RedesignedHeaderProps {
  /** When provided, overrides the path-derived active key. */
  active?: PrimaryKey;
}

/**
 * The redesigned alchm.kitchen header: 6 primary nav slots, mega-menus,
 * the omnibar search (⌘K), the live planetary chip, notifications, and the user chip.
 *
 * Sticky and present on every route. NAV_IA is the single source of truth.
 */
export function RedesignedHeader({ active }: RedesignedHeaderProps = {}): JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const resolved = active ?? activePrimaryFromPathname(pathname);

  const [openMenu, setOpenMenu] = useState<PrimaryKey | "none">("none");
  const [accountOpen, setAccountOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  // Generous 400ms delay so a slow cursor can bridge from the pill button to
  // the mega-menu without the panel snapping shut mid-transit. A taller hover
  // bridge (below) also catches the gap between trigger and panel.
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenMenu("none"), 400);
  };
  const cancelClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  // Close mega-menus on route change
  useEffect(() => {
    setOpenMenu("none");
    setAccountOpen(false);
  }, [pathname]);

  // The account menu is click-driven (not hover, like the mega-menus), so it
  // owns its own Escape / click-outside listener scoped to the chip subtree.
  // Focus returns to the trigger on Escape so keyboard users aren't stranded.
  useEffect(() => {
    if (!accountOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountOpen(false);
        accountRef.current?.querySelector("button")?.focus();
      }
    };
    const onDocMouseDown = (e: MouseEvent) => {
      const root = accountRef.current;
      if (!root) return;
      if (e.target instanceof Node && !root.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDocMouseDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDocMouseDown);
    };
  }, [accountOpen]);

  // Close on Escape, and close on mousedown outside the header. The previous
  // implementation used a full-viewport overlay div (z-30) for click-outside,
  // but it sat above the hover bridge (z-auto) and stole mouseenter events
  // during pill → menu transit, causing the menu to snap shut mid-hover.
  // A document listener gives us click-outside without any z-index footprint.
  useEffect(() => {
    if (openMenu === "none") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu("none");
    };
    const onDocMouseDown = (e: MouseEvent) => {
      const root = rootRef.current;
      if (!root) return;
      if (e.target instanceof Node && !root.contains(e.target)) {
        setOpenMenu("none");
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDocMouseDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDocMouseDown);
    };
  }, [openMenu]);

  if (pathname === "/admin" || pathname?.startsWith("/admin/")) {
    return <></>;
  }

  const userInitial = session?.user?.name?.[0]?.toUpperCase() ?? "G";
  const userName = session?.user?.name ?? "Guest";
  const userId = session?.user?.id?.slice(0, 8).toUpperCase() ?? "VISITOR";

  return (
    <div
      ref={rootRef}
      data-alchm-header="true"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 40,
        background: "rgba(7,6,11,0.7)",
        backdropFilter: "blur(14px)",
        borderBottom: "1px solid var(--line)",
        color: "var(--fg)",
      }}
    >
      <style>{`
        .alchm-header-grid {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr);
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          /* Wide enough for the full pill row beside a signed-in right-hand group. */
          max-width: 1720px;
          margin: 0 auto;
        }
        @media (min-width: 400px) {
          .alchm-header-grid { gap: 16px; padding: 12px 20px; }
        }
        @media (min-width: 900px) {
          .alchm-header-grid { grid-template-columns: auto minmax(0, 1fr) auto; }
        }
        @media (min-width: 1024px) {
          .alchm-header-grid { padding: 12px 28px; gap: 24px; }
        }
        .alchm-pillnav {
          display: none;
          position: relative;
        }
        /*
         * The pill nav is a size container: it takes the width the logo and
         * the right-hand group leave, and never pushes the page wider. The
         * tiers below fit the pills to that width, which depends on the
         * viewport and the auth state. The full row is 855px, but between
         * 900 and 1600 it is given only 295–840px (measured 2026-09-24).
         * When this column sized to its content, the page overflowed by up
         * to 416px.
         */
        @media (min-width: 900px) {
          .alchm-pillnav {
            display: flex; justify-content: center;
            container: alchm-pillnav / inline-size;
          }
        }
        .alchm-pill {
          display: flex; gap: 6px; padding: 5px;
          background: rgba(255,255,255,0.025);
          border: 1px solid var(--line);
          border-radius: 999px;
          /* If a font renders wider than the tier widths assume, the row
             scrolls inside itself rather than overlapping its neighbours. */
          min-width: 0;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .alchm-pill::-webkit-scrollbar { display: none; }
        .alchm-pill-btn {
          display: flex; align-items: center; gap: 8px;
          padding: 8px 16px;
          font-family: var(--f-mono);
          font-size: 11px;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: var(--fg-mute);
          background: transparent;
          border: none;
          border-radius: 999px;
          cursor: pointer;
          white-space: nowrap;
          text-decoration: none;
          transition: background 160ms ease, color 160ms ease;
        }
        .alchm-pill-btn:hover { color: var(--fg); background: rgba(255,255,255,0.04); }
        .alchm-pill-btn[data-active="true"],
        .alchm-pill-btn[data-open="true"] {
          color: var(--fg);
          background: rgba(255,255,255,0.08);
        }
        /*
         * Pill tiers, widest first. Each threshold is the natural width of the
         * tier above it (JetBrains Mono, measured 2026-09-24) plus 1.5% for
         * rendering differences between browsers:
         *   full 855 → snug 669 → tight 612 → labels only 498 → icons only 232.
         * Every section stays reachable in every tier. The icons-only tier
         * keeps each label for screen readers, and hovering a pill still opens
         * its mega-menu, which names the section.
         */
        @container alchm-pillnav (width < 868px) {
          .alchm-pill { gap: 2px; }
          .alchm-pill-btn { padding: 8px 12px; letter-spacing: 0.1em; }
          .alchm-pill-chevron { display: none; }
        }
        @container alchm-pillnav (width < 680px) {
          .alchm-pill-btn { padding: 8px 10px; gap: 6px; letter-spacing: 0.06em; }
        }
        @container alchm-pillnav (width < 622px) {
          .alchm-pill-glyph { display: none; }
        }
        @container alchm-pillnav (width < 506px) {
          .alchm-pill-btn { position: relative; min-height: calc(1lh + 16px); }
          .alchm-pill-glyph { display: block; width: 15px; height: 15px; }
          .alchm-pill-label {
            position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0;
            overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0;
          }
        }
        .alchm-header-right { display: flex; align-items: center; justify-content: flex-end; gap: 10px; }
        @media (max-width: 399px) {
          .alchm-header-right { gap: 6px; }
          .alchm-header-signin { padding: 8px 10px; gap: 6px; letter-spacing: 0.08em; }
        }
        .alchm-header-userchip {
          display: flex; align-items: center; gap: 8px;
          padding: 4px 4px 4px 10px;
          background: transparent;
          border: 1px solid var(--line);
          border-radius: 999px;
          cursor: pointer; color: inherit;
          text-decoration: none;
        }
        .alchm-header-userchip-text { display: none; max-width: 140px; text-align: right; line-height: 1.2; }
        .alchm-header-userchip-text > div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        /* Below 1440 the name's width is worth more to the pill labels; the
           account menu still shows the name and email. */
        @media (min-width: 1440px) {
          .alchm-header-userchip-text { display: block; }
        }
        .alchm-header-avatar {
          width: 28px; height: 28px; border-radius: 50%;
          background: linear-gradient(135deg, var(--accent), var(--accent-2));
          display: flex; align-items: center; justify-content: center;
          font-family: var(--f-display); font-style: italic; font-size: 14px;
          color: var(--bg);
        }
        .alchm-header-planet { display: none; }
        @media (min-width: 1024px) {
          .alchm-header-planet { display: flex; }
        }
        .alchm-account-wrap { position: relative; }
        .alchm-account-menu {
          position: absolute;
          top: calc(100% + 10px);
          right: 0;
          min-width: 224px;
          padding: 6px;
          background: var(--bg-elev, #12101d);
          border: 1px solid var(--line);
          border-radius: 12px;
          box-shadow: 0 18px 44px rgba(0,0,0,0.55);
          z-index: 70;
        }
        .alchm-account-head {
          padding: 10px 12px 8px;
          border-bottom: 1px solid var(--line);
          margin-bottom: 6px;
        }
        .alchm-account-item {
          display: flex; align-items: center; gap: 10px;
          width: 100%;
          padding: 9px 12px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: var(--fg-mute);
          font-family: var(--f-mono);
          font-size: 11px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          text-align: left;
          text-decoration: none;
          cursor: pointer;
        }
        .alchm-account-item:hover,
        .alchm-account-item:focus-visible {
          background: rgba(255,255,255,0.05);
          color: var(--fg);
          outline: none;
        }
        .alchm-account-sep {
          height: 1px;
          background: var(--line);
          margin: 6px 4px;
        }
        .alchm-account-signout:hover,
        .alchm-account-signout:focus-visible {
          background: color-mix(in oklch, #ef4444, transparent 86%);
          color: #fca5a5;
        }
      `}</style>

      <WalletUtilityStrip />

      <div className="alchm-header-grid">
        {/* LEFT — logo + planetary chip */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Logo size={22} />
          <div className="alchm-header-planet">
            <div
              style={{
                width: 1,
                height: 22,
                background: "var(--line)",
                marginRight: 14,
              }}
            />
            <PlanetaryChip href="/#tonight-placements" />
          </div>
        </div>

        {/* CENTER — primary nav pill (hidden on small screens) */}
        <nav className="alchm-pillnav" aria-label="Primary navigation">
          {/*
            Invisible hover bridge spanning the gap between the pill's bottom
            edge and the mega-menu top. Without it, the cursor exits the pill
            before reaching the panel and the close timer can fire mid-transit.
            Anchored to .alchm-pillnav (position: relative) and only rendered
            when a menu is open, so it never blocks header chrome interaction.
          */}
          {openMenu !== "none" && (
            <div
              aria-hidden="true"
              onMouseEnter={cancelClose}
              onMouseLeave={scheduleClose}
              style={{
                position: "absolute",
                top: "100%",
                left: 0,
                right: 0,
                height: 32,
                pointerEvents: "auto",
              }}
            />
          )}
          {/* The hover-open nav genuinely is not keyboard-reachable, and this
              rule is right to say so. Suppressed rather than "fixed", because
              the only fix that does not change behaviour is renaming these to
              pointer events — which adds no keyboard access at all and DOES
              change touch behaviour (pointerenter/leave fire on tap; mouse
              events do not). This component is deliberately fenced off; a real
              fix means focus/blur handling and an Escape route, not a rename. */}
          {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- hover-open nav pill; needs a real keyboard affordance, not an event rename */}
          <div className="alchm-pill" onMouseLeave={scheduleClose} onMouseEnter={cancelClose}>
            {PRIMARY_KEYS.map((k) => {
              const section = NAV_IA[k];
              const isActive = k === resolved;
              const isOpen = k === openMenu;
              const hasMenu = section.routes.length > 0;

              const button = (
                <button
                  key={k}
                  type="button"
                  className="alchm-pill-btn"
                  data-active={isActive}
                  data-open={isOpen}
                  onMouseEnter={() => {
                    cancelClose();
                    if (hasMenu) setOpenMenu(k);
                    else setOpenMenu("none");
                  }}
                  onFocus={() => {
                    if (hasMenu) setOpenMenu(k);
                  }}
                  onClick={() => {
                    if (!hasMenu) {
                      router.push(section.path);
                      return;
                    }
                    // Pointer clicks focus the button before firing click. Because
                    // onFocus already opens the menu, toggling here immediately
                    // closed it again on a user's first click.
                    setOpenMenu(k);
                  }}
                  aria-expanded={hasMenu ? isOpen : undefined}
                  aria-controls={hasMenu ? `alchm-mega-menu-${k}` : undefined}
                >
                  <Glyph name={section.glyph} size={13} stroke={1.4} className="alchm-pill-glyph" />
                  <span className="alchm-pill-label">{section.label}</span>
                  {hasMenu && (
                    <Glyph
                      name="chevron"
                      size={9}
                      stroke={1.6}
                      className="alchm-pill-chevron"
                      style={{
                        transform: `rotate(${isOpen ? 90 : 0}deg)`,
                        transition: "transform 180ms ease",
                        opacity: 0.6,
                      }}
                    />
                  )}
                </button>
              );

              return hasMenu ? (
                button
              ) : (
                <Link
                  key={k}
                  href={section.path}
                  className="alchm-pill-btn"
                  data-active={isActive}
                  aria-current={isActive ? "page" : undefined}
                  // No mega-menu names this section on hover, so in the
                  // icons-only tier the tooltip is what does.
                  title={section.label}
                  onMouseEnter={() => {
                    cancelClose();
                    setOpenMenu("none");
                  }}
                >
                  <Glyph name={section.glyph} size={13} stroke={1.4} className="alchm-pill-glyph" />
                  <span className="alchm-pill-label">{section.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* RIGHT — search, notifications, user chip */}
        <div className="alchm-header-right">
          <OmnibarShell />

          <GroceryCartButton />
          {status === "authenticated" && <MessagesBadge />}
          {status === "authenticated" && <NotificationBell />}

          {status === "authenticated" ? (
            <div className="alchm-account-wrap" ref={accountRef}>
              <button
                type="button"
                className="alchm-header-userchip"
                aria-label="Your account"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((v) => !v)}
              >
                <div className="alchm-header-userchip-text">
                  <div style={{ fontSize: 11, color: "var(--fg)" }}>{userName}</div>
                  <div
                    className="t-mono"
                    style={{
                      fontSize: 9,
                      color: "var(--fg-mute)",
                      letterSpacing: "0.12em",
                    }}
                  >
                    {userId}
                  </div>
                </div>
                <div className="alchm-header-avatar">{userInitial}</div>
              </button>

              {accountOpen && (
                <div className="alchm-account-menu" role="menu" aria-label="Account">
                  <div className="alchm-account-head">
                    <div style={{ fontSize: 12, color: "var(--fg)" }}>{userName}</div>
                    {session?.user?.email && (
                      <div
                        className="t-mono"
                        style={{
                          fontSize: 9,
                          color: "var(--fg-faint)",
                          letterSpacing: "0.06em",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {session.user.email}
                      </div>
                    )}
                  </div>

                  {ACCOUNT_LINKS.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      role="menuitem"
                      className="alchm-account-item"
                      onClick={() => setAccountOpen(false)}
                    >
                      <Glyph name={l.glyph} size={13} stroke={1.4} />
                      {l.label}
                    </Link>
                  ))}

                  <div className="alchm-account-sep" />

                  <button
                    type="button"
                    role="menuitem"
                    className="alchm-account-item alchm-account-signout"
                    onClick={() => {
                      setAccountOpen(false);
                      void signOut({ callbackUrl: "/" });
                    }}
                  >
                    <Glyph name="logout" size={13} stroke={1.4} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="alchm-pill-btn alchm-header-signin"
              style={{
                background: "color-mix(in oklch, var(--accent), transparent 70%)",
                border: "1px solid color-mix(in oklch, var(--accent), transparent 50%)",
                color: "var(--fg)",
              }}
            >
              <Glyph name="google" size={13} stroke={1.4} />
              Sign in
            </Link>
          )}
        </div>
      </div>

      {/* MEGA MENU — click-outside is handled by a document mousedown listener
          above, so no z-index-fighting overlay sits between the pill and the
          menu. The hover bridge inside .alchm-pillnav handles the hover gap. */}
      {openMenu !== "none" && (
        <MegaMenu
          menuKey={openMenu}
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
          onSelect={() => setOpenMenu("none")}
        />
      )}
    </div>
  );
}

function MegaMenu({
  menuKey,
  onMouseEnter,
  onMouseLeave,
  onSelect,
}: {
  menuKey: PrimaryKey;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onSelect: () => void;
}): JSX.Element | null {
  const m = NAV_IA[menuKey];
  if (!m?.routes.length) return null;
  const featured = FEATURED_TILE[menuKey];

  const groupDef = MENU_GROUPS[menuKey];
  const groups: Array<{ label: string | null; routes: NavRoute[] }> = (() => {
    if (!groupDef) return [{ label: null, routes: m.routes }];
    const claimed = new Set(groupDef.flatMap((g) => g.paths));
    const out: Array<{ label: string | null; routes: NavRoute[] }> = groupDef.map((g) => ({
      label: g.label,
      routes: g.paths
        .map((p) => m.routes.find((r) => r.path === p))
        .filter((r): r is NavRoute => Boolean(r)),
    }));
    const orphans = m.routes.filter((r) => !claimed.has(r.path));
    if (orphans.length > 0) out.push({ label: "More", routes: orphans });
    return out;
  })();

  const renderRoute = (r: NavRoute): JSX.Element => {
    const inner = (
      <>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--line)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--fg-dim)",
            flexShrink: 0,
          }}
        >
          <Glyph name={r.glyph} size={14} stroke={1.4} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontFamily: "var(--f-body)", fontSize: 14, color: "var(--fg)" }}>
              {r.label}
            </span>
            {r.external && (
              <Glyph
                name="arrow"
                size={10}
                stroke={1.6}
                style={{ color: "var(--fg-faint)", transform: "rotate(-45deg)" }}
              />
            )}
            {r.premium && (
              <span
                className="t-mono"
                style={{
                  fontSize: 8.5,
                  color: "var(--accent-2)",
                  letterSpacing: "0.16em",
                  border: "1px solid color-mix(in oklch, var(--accent-2), transparent 60%)",
                  padding: "1px 5px",
                  borderRadius: 3,
                }}
              >
                PREMIUM
              </span>
            )}
          </div>
          <div
            className="t-mono"
            style={{
              fontSize: 9,
              color: "var(--fg-mute)",
              letterSpacing: "0.12em",
              marginTop: 2,
            }}
          >
            {r.hint.toUpperCase()}
          </div>
        </div>
        <Glyph
          name="arrow"
          size={12}
          stroke={1.4}
          style={{ color: "var(--fg-faint)", opacity: 0.5 }}
        />
      </>
    );

    const style: React.CSSProperties = {
      display: "grid",
      gridTemplateColumns: "32px 1fr auto",
      gap: 12,
      alignItems: "center",
      padding: "12px 14px",
      borderRadius: 10,
      color: "inherit",
      textDecoration: "none",
      transition: "background 140ms ease",
    };

    const hoverIn = (e: React.MouseEvent<HTMLElement>) => {
      e.currentTarget.style.background = "rgba(255,255,255,0.05)";
    };
    const hoverOut = (e: React.MouseEvent<HTMLElement>) => {
      e.currentTarget.style.background = "transparent";
    };

    return r.external ? (
      <a
        key={r.path}
        href={r.path}
        target="_blank"
        rel="noopener noreferrer"
        style={style}
        onClick={onSelect}
        onMouseEnter={hoverIn}
        onMouseLeave={hoverOut}
      >
        {inner}
      </a>
    ) : (
      <Link
        key={r.path}
        href={r.path}
        style={style}
        onClick={onSelect}
        onMouseEnter={hoverIn}
        onMouseLeave={hoverOut}
      >
        {inner}
      </Link>
    );
  };

  return (
    // Same call as the nav pill: the hover handlers are a bridge that keeps the
    // menu open while the pointer travels into it. Named suppression rather
    // than a rename to pointer events — see the pill for why.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- hover-bridge on a role="region" panel; needs a real keyboard affordance
    <div
      id={`alchm-mega-menu-${menuKey}`}
      role="region"
      aria-label={`${m.label} navigation`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: "100%",
        zIndex: 35,
        background: "rgba(10,7,18,0.96)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid var(--line)",
        boxShadow: "0 30px 80px -20px rgba(0,0,0,0.6)",
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: "30px 32px",
          display: "grid",
          gridTemplateColumns: "1.6fr 1fr",
          gap: 40,
        }}
      >
        {/* LEFT — grouped route list */}
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 22,
            }}
          >
            <Glyph name={m.glyph} size={18} stroke={1.2} style={{ color: "var(--accent)" }} />
            <span className="t-tag" style={{ color: "var(--accent)" }}>
              {m.label.toUpperCase()}
            </span>
            <span style={{ flex: 1, height: 1, background: "var(--line)" }} />
            <span
              className="t-mono"
              style={{ fontSize: 10, color: "var(--fg-mute)", letterSpacing: "0.14em" }}
            >
              {m.routes.length} ROUTES
            </span>
          </div>

          {groups.map((group, idx) => (
            <div
              key={group.label ?? `flat-${idx}`}
              style={{ marginBottom: idx === groups.length - 1 ? 0 : 26 }}
            >
              {group.label && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    margin: "0 0 10px",
                    paddingLeft: 4,
                  }}
                >
                  <span
                    className="t-mono"
                    style={{
                      fontSize: 9.5,
                      color: "var(--accent-2)",
                      letterSpacing: "0.22em",
                      textTransform: "uppercase",
                    }}
                  >
                    {group.label}
                  </span>
                  <span
                    style={{ flex: 1, height: 1, background: "var(--line)", opacity: 0.5 }}
                  />
                </div>
              )}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                  gap: 6,
                }}
              >
                {group.routes.map(renderRoute)}
              </div>
            </div>
          ))}
        </div>

        {/* RIGHT — featured / contextual tile */}
        <Link
          href={featured.href}
          onClick={onSelect}
          className="alchm-panel-glow"
          style={{
            padding: 22,
            position: "relative",
            overflow: "hidden",
            color: "inherit",
            textDecoration: "none",
            display: "block",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: -30,
              right: -30,
              opacity: 0.25,
              pointerEvents: "none",
            }}
          >
            <Glyph
              name={featured.glyph}
              size={140}
              stroke={0.6}
              style={{ color: "var(--accent)" }}
            />
          </div>
          <div style={{ position: "relative" }}>
            <div className="t-tag" style={{ marginBottom: 8, color: "var(--accent-2)" }}>
              {featured.tag}
            </div>
            <div
              className="t-display"
              style={{
                fontSize: 22,
                color: "var(--fg)",
                lineHeight: 1.15,
                marginBottom: 8,
              }}
            >
              {featured.title}
            </div>
            <p
              style={{
                fontSize: 12,
                color: "var(--fg-dim)",
                lineHeight: 1.55,
                margin: "0 0 14px",
              }}
            >
              {featured.sub}
            </p>
            <span
              className="alchm-btn"
              style={{
                padding: "8px 14px",
                fontSize: 10,
                background:
                  "linear-gradient(180deg, color-mix(in oklch, var(--accent), transparent 60%), color-mix(in oklch, var(--accent), transparent 80%))",
                borderColor: "color-mix(in oklch, var(--accent), transparent 40%)",
              }}
            >
              {featured.cta.toUpperCase()} <Glyph name="arrow" size={12} />
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}

export default RedesignedHeader;
