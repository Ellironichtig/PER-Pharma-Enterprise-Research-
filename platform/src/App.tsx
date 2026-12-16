import { Suspense, lazy } from 'react';
import { Alert, Button, Spin } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { useResearchState } from './services/dataContext';
const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const CompanyPage = lazy(() => import('./pages/CompanyPage'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
const ProcessPage = lazy(() => import('./pages/ProcessPage'));
const EquipmentPage = lazy(() => import('./pages/EquipmentPage'));
const QualityPage = lazy(() => import('./pages/QualityPage'));
const ProductionDataPage = lazy(() => import('./pages/ProductionDataPage'));
const AdvantagesPage = lazy(() => import('./pages/AdvantagesPage'));
const EvidencePage = lazy(() => import('./pages/EvidencePage'));

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="card w-full max-w-md px-6 py-8 text-center">
        <Spin size="large" />
        <div className="mt-4 text-base font-semibold text-ink">正在加载研究数据</div>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          正在读取企业、药品、工艺、设备、质量、生产数据、竞争优势与来源台账，并校验来源引用关系。
        </p>
      </div>
    </div>
  );
}

function PageLoading() {
  return (
    <div className="card flex items-center gap-3 p-6 text-sm text-muted">
      <Spin size="small" />
      正在加载该研究模块…
    </div>
  );
}

function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="card w-full max-w-2xl px-6 py-8">
        <h1 className="text-lg font-semibold text-ink">研究数据读取失败</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          平台未能读取或校验通过本地研究数据。请确认数据构建脚本已运行，且浏览器可以访问 public/data/。
        </p>
        <Alert
          className="mt-4"
          type="error"
          showIcon
          message="错误详情"
          description={<span className="whitespace-pre-wrap text-xs">{message}</span>}
        />
        <Button className="mt-4" type="primary" icon={<ReloadOutlined />} onClick={onRetry}>
          重新加载
        </Button>
      </div>
    </div>
  );
}

export default function App() {
  const { loading, error, data, reload } = useResearchState();

  if (loading) return <LoadingScreen />;
  if (error || !data) return <ErrorScreen message={error ?? '未能读取研究数据。'} onRetry={reload} />;

  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<OverviewPage />} />
          <Route path="company" element={<CompanyPage />} />
          <Route path="product" element={<ProductPage />} />
          <Route path="process" element={<ProcessPage />} />
          <Route path="equipment" element={<EquipmentPage />} />
          <Route path="quality" element={<QualityPage />} />
          <Route path="data" element={<ProductionDataPage />} />
          <Route path="advantages" element={<AdvantagesPage />} />
          <Route path="sources" element={<EvidencePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      </Suspense>
    </HashRouter>
  );
}
