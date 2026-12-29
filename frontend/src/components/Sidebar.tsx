import React from 'react'
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  History,
  LayoutDashboard,
  Leaf,
  Mic,
  PhoneCall,
  ScanLine,
  Settings,
  ShieldCheck,
  Upload,
  User,
  X,
} from 'lucide-react'
import type { Lang, NavTab } from '../types'

interface Props {
  lang: Lang
  activeTab: NavTab
  collapsed: boolean
  mobileOpen: boolean
  farmerName: string
  locationLabel?: string
  onSelect: (tab: NavTab) => void
  onToggleCollapse: () => void
  onCloseMobile: () => void
}

interface NavItem {
  id: NavTab
  te: string
  en: string
  icon: React.ComponentType<{ className?: string }>
}

const MAIN_ITEMS: NavItem[] = [
  { id: 'dashboard', te: 'డాష్‌బోర్డ్', en: 'Dashboard', icon: LayoutDashboard },
  { id: 'analyze', te: 'వ్యాధి గుర్తింపు', en: 'AI Disease Detection', icon: ScanLine },
  { id: 'voice', te: 'వాయిస్ సహాయకుడు', en: 'Voice Assistant', icon: Mic },
  { id: 'upload', te: 'ఫోటో అప్‌లోడ్', en: 'Upload Crop Image', icon: Upload },
  { id: 'history', te: 'నా పంటల చరిత్ర', en: 'My Crop History', icon: History },
  { id: 'weather', te: 'వాతావరణం & ప్రాంతం', en: 'Weather & Location', icon: CloudSun },
  { id: 'prevention', te: 'వ్యాధి నివారణ', en: 'Disease Prevention', icon: ShieldCheck },
  { id: 'reminders', te: 'సంరక్షణ రిమైండర్లు', en: 'Crop Care Reminders', icon: Bell },
  { id: 'expert', te: 'నిపుణుడి సలహా', en: 'Consult Expert', icon: PhoneCall },
]

export const Sidebar: React.FC<Props> = ({
  lang,
  activeTab,
  collapsed,
  mobileOpen,
  farmerName,
  locationLabel,
  onSelect,
  onToggleCollapse,
  onCloseMobile,
}) => {
  const renderNavContent = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed
    return (
      <div className="flex h-full flex-col bg-[#14532d] text-emerald-50">
        {/* Top Branding */}
        <div className={`flex items-center ${isCollapsed ? 'justify-center px-2' : 'justify-between px-4'} h-16 shrink-0`}>
          <button
            type="button"
            onClick={() => {
              onSelect('dashboard')
              if (isMobile) onCloseMobile()
            }}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-emerald-100">
              <Leaf className="h-5 w-5" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="text-base font-bold tracking-tight text-white leading-tight truncate">
                  CROP DOCTOR
                </div>
                <div className="text-[11px] text-emerald-200/85 truncate">
                  {lang === 'te' ? 'రైతు పంట వైద్యుడు' : 'Smart Farm Advisor'}
                </div>
              </div>
            )}
          </button>

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Primary Menu Items */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-0.5" aria-label="Main navigation">
          {MAIN_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id)
                  if (isMobile) onCloseMobile()
                }}
                title={isCollapsed ? (lang === 'te' ? item.te : item.en) : undefined}
                className={`group flex w-full items-center ${isCollapsed ? 'justify-center px-2' : 'px-3'} gap-3 rounded-xl py-2.5 text-[13.5px] font-medium transition ${
                  active
                    ? 'bg-white text-[#14532d] shadow-sm font-semibold'
                    : 'text-emerald-100/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-[#14532d]' : 'text-emerald-200/90 group-hover:text-white'}`} />
                {!isCollapsed && (
                  <span className="truncate">{lang === 'te' ? item.te : item.en}</span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Bottom Profile & Settings */}
        <div className="shrink-0 px-2.5 pb-3 pt-2 space-y-1 bg-[#104224]/70">
          <button
            type="button"
            onClick={() => {
              onSelect('settings')
              if (isMobile) onCloseMobile()
            }}
            title={isCollapsed ? (lang === 'te' ? 'సెట్టింగ్‌లు' : 'Settings') : undefined}
            className={`flex w-full items-center ${isCollapsed ? 'justify-center px-2' : 'px-3'} gap-3 rounded-xl py-2.5 text-[13.5px] font-medium transition ${
              activeTab === 'settings'
                ? 'bg-white text-[#14532d] shadow-sm font-semibold'
                : 'text-emerald-100/90 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Settings className="h-[18px] w-[18px] shrink-0" />
            {!isCollapsed && (
              <span className="truncate">{lang === 'te' ? 'సెట్టింగ్‌లు' : 'Settings'}</span>
            )}
          </button>

          <div className={`flex items-center ${isCollapsed ? 'justify-center px-1' : 'px-3'} gap-2.5 rounded-xl py-2 text-emerald-100/90`}>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-800/90 text-emerald-100">
              <User className="h-4 w-4" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {farmerName || (lang === 'te' ? 'రైతు ప్రొఫైల్' : 'Farmer Profile')}
                </div>
                {locationLabel && (
                  <div className="text-[11px] text-emerald-200/75 truncate">
                    {locationLabel}
                  </div>
                )}
              </div>
            )}
          </div>

          {!isMobile && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-medium text-emerald-200/80 hover:bg-white/10 hover:text-white transition"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              {!collapsed && <span>{lang === 'te' ? 'కుదించండి' : 'Collapse'}</span>}
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-2xl">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
