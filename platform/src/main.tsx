import React from 'react';
import ReactDOM from 'react-dom/client';
import { App as AntdApp, ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import 'antd/dist/reset.css';
import '@xyflow/react/dist/style.css';
import './index.css';
import App from './App';
import { ResearchProvider } from './services/dataContext';
import { GlobalFilterProvider } from './services/globalFilters';
import { SourceDrawerProvider } from './services/sourceDrawerContext';

const theme = {
  token: {
    colorPrimary: '#0f8f8f',
    colorInfo: '#0f8f8f',
    colorLink: '#0a6b6b',
    colorText: '#16283a',
    colorTextSecondary: '#5d7286',
    colorBorder: '#dbe4ec',
    colorBorderSecondary: '#e7edf2',
    colorBgLayout: '#0b1622',
    borderRadius: 8,
    fontFamily:
      '"IBM Plex Sans", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
    fontSize: 13,
  },
  components: {
    Table: {
      headerBg: '#f1f5f8',
      headerColor: '#33475b',
      headerSplitColor: 'transparent',
      rowHoverBg: '#f3faf9',
      cellPaddingBlock: 9,
      cellPaddingInline: 10,
      fontSize: 12,
    },
    Drawer: {
      paddingLG: 20,
    },
    Button: {
      controlHeight: 34,
    },
    Select: {
      optionFontSize: 13,
    },
    Collapse: {
      headerBg: '#f5f8fa',
      contentBg: '#ffffff',
    },
  },
};

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ConfigProvider locale={zhCN} theme={theme}>
      <AntdApp>
      <ResearchProvider>
        <GlobalFilterProvider>
          <SourceDrawerProvider>
            <App />
          </SourceDrawerProvider>
        </GlobalFilterProvider>
      </ResearchProvider>
      </AntdApp>
    </ConfigProvider>
  </React.StrictMode>,
);
