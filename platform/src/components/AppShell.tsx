import { useEffect, useMemo, useState } from 'react';
import { Badge, Button } from 'antd';
import {
  ApartmentOutlined,
  BankOutlined,
  BarChartOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  FilterOutlined,
  MenuOutlined,
  MedicineBoxOutlined,
  SafetyCertificateOutlined,
  ToolOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useResearch } from '../services/dataContext';
import { useGlobalFilters } from '../services/globalFilters';
import { GlobalSearch } from './GlobalSearch';
import { GlobalFilterDrawer } from './GlobalFilterDrawer';
import { SourceDetailDrawer } from './SourceDetailDrawer';

const MODULE_ROUTES: Record<string, string> = {
  overview: '/company',
  product: '/product',
  process: '/process',
  equipment: '/equipment',
  quality: '/quality',
  data: '/data',
  advantage: '/advantages',
  sources: '/sources',
};

const MODULE_ICONS: Record<string, JSX.Element> = {
  overview: <BankOutlined />,
  product: <MedicineBoxOutlined />,
  process: <ApartmentOutlined />,
  equipment: <ToolOutlined />,
  quality: <SafetyCertificateOutlined />,
  data: <BarChartOutlined />,
  advantage: <TrophyOutlined />,
  sources: <DatabaseOutlined />,
};

interface NavEntry {
  to: string;
  code: string;
  label: string;
  icon: JSX.Element;
}

export function AppShell() {
  const { data, sourceStats } = useResearch();
  const { activeCount, openDrawer } = useGlobalFilters();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  const moduleEntries = useMemo<NavEntry[]>(
    () =>
      data.project.modules
        .filter((module) => MODULE_ROUTES[module.id])
        .map((module) => ({
          to: MODULE_ROUTES[module.id],
          code: module.letter,
          label: module.label,
          icon: MODULE_ICONS[module.id] ?? <DatabaseOutlined />,
        })),
    [data.project.modules],
  );

  const entries: NavEntry[] = useMemo(
    () => [
      { to: '/', code: '总览', label: '项目总览', icon: <DashboardOutlined /> },
      ...moduleEntries,
    ],
    [moduleEntries],
  );

  const currentLabel = useMemo(() => {
    const path = location.pathname === '/' ? '/' : `/${location.pathname.split('/')[1]}`;
    return entries.find((entry) => entry.to === path)?.label ?? '页面未找到';
  }, [entries, location.pathname]);

  const project = data.project;
  const publicOnly = project.phase7_public_data_only === true || project.phase8_public_data_only === true;
  const phase6Waived = project.phase6_waived_by_user === true || data.visit.status === 'waived';

  return (
    <div className="min-h-screen bg-canvas">
      {mobileOpen ? (
        <button
          type="button"
          aria-label="关闭导航"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col overflow-y-auto bg-sidebar text-slate-200 transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-lg font-bold text-white shadow">
              江
            </div>
            <div className="min-w-0">
              <div className="truncate text-base font-semibold tracking-wide text-white">华润江中</div>
              <div className="mt-0.5 text-[11px] leading-tight text-slate-400">制药企业研究与生产可视化平台</div>
            </div>
          </div>
          <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs leading-relaxed text-slate-300">
            <strong className="text-slate-100">健胃消食片 · 口服固体制剂</strong>
            <br />
            药学专业工程训练 · 公开资料版
          </div>
        </div>

        <nav className="flex-1 px-3 py-4" aria-label="研究模块导航">
          <div className="px-2 pb-2 text-[10px] font-semibold tracking-[0.18em] text-slate-500">研究导航</div>
          <div className="space-y-1">
            {entries.map((entry) => (
              <NavLink
                key={entry.to}
                to={entry.to}
                end={entry.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition ${
                    isActive
                      ? 'bg-accent/20 font-medium text-white ring-1 ring-accent/40'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`
                }
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center text-[15px] text-slate-400">
                  {entry.icon}
                </span>
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                <span className="rounded bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  {entry.code}
                </span>
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="space-y-3 border-t border-white/10 px-5 py-4 text-[11px] leading-relaxed text-slate-400">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span>来源台账</span>
              <span className="font-mono text-slate-200">{sourceStats.total}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>页面级已核对</span>
              <span className="font-mono text-slate-200">{sourceStats.deskChecked}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>人工已复核</span>
              <span className="font-mono text-slate-200">{sourceStats.humanChecked}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>现场已核实</span>
              <span className={`font-mono ${sourceStats.fieldChecked === 0 ? 'text-amber-300' : 'text-slate-200'}`}>
                {sourceStats.fieldChecked}
              </span>
            </div>
          </div>
          {sourceStats.fieldChecked === 0 ? (
            <div className="rounded border border-amber-400/20 bg-amber-400/10 px-2.5 py-2 text-amber-200">
              现场核实为 0 条，研究结论为公开资料判断。
            </div>
          ) : null}
          <div className="font-mono text-[10px] text-slate-500">
            数据截止 {project.as_of} · 版本 {project.version}
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:ml-[264px]">
        <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <button
              type="button"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink lg:hidden"
              aria-label="打开导航"
              onClick={() => setMobileOpen(true)}
            >
              <MenuOutlined />
            </button>
            <div className="hidden shrink-0 text-xs text-muted md:block">
              <span>华润江中研究平台</span>
              <span className="mx-2 text-line">/</span>
              <span className="font-medium text-ink">{currentLabel}</span>
            </div>
            <div className="order-3 w-full lg:order-none lg:w-auto lg:flex-1">
              <GlobalSearch />
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              {publicOnly ? (
                <span className="hidden rounded-full bg-accent-light px-2.5 py-1 text-[11px] font-medium text-accent-dark sm:inline">
                  公开资料版
                </span>
              ) : null}
              {phase6Waived ? (
                <span className="hidden rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 sm:inline">
                  阶段6略过
                </span>
              ) : null}
              <Badge count={activeCount} size="small" offset={[-2, 2]}>
                <Button icon={<FilterOutlined />} onClick={openDrawer}>
                  <span className="hidden sm:inline">全局筛选</span>
                </Button>
              </Badge>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>

        <footer className="border-t border-white/10 px-4 py-5 text-[11px] leading-relaxed text-slate-400 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="max-w-4xl">
              项目声明：{project.disclaimer}
            </div>
            <div className="shrink-0 font-mono text-slate-500">
              数据截止 {project.as_of} · 项目版本 {project.version}
            </div>
          </div>
        </footer>
      </div>

      <GlobalFilterDrawer />
      <SourceDetailDrawer />
    </div>
  );
}
