# ddl-calendar-front

## description

实现多平台截稿日统一管理, 以前端日历形式/列表形式展示(v1.0.0), 支持便签, 随手记等功能(v1.0.1), 支持多平台同步企划数据

## 项目架构

**前端**: Vite + Vue3 + Pinia + Echarts + NaiveUI + Tailwind CSS

**数据获取**: Playwright

**桌面**: Electron 41 + electron-vite

**后端**: Python Flask (快速迭代期)

**数据库**: 本地SQLite (快速迭代期) 考虑到隐私需求不启用云端数据库

### 目录结构

```
ddl-calendar-front/
├── electron/                    # Electron 主进程
│   ├── main.ts                 # 主进程入口（窗口管理、IPC）
│   └── preload.ts              # 预加载脚本（安全桥接）
├── src/                        # Vue 前端
│   ├── api/                    # API 调用
│   ├── components/             # 公共组件
│   ├── stores/                 # Pinia 状态
│   ├── views/                  # 页面
│   │   ├── calendar/           # 日历视图
│   │   ├── project-list/       # 企划列表
│   │   └── project-detail/     # 企划详情
│   └── types/                  # TS 类型
├── scripts/                    # 工具脚本
│   └── capture-response.mjs    # 接口抓取
├── public/capture/             # 抓取数据存储
└── electron.vite.config.ts     # Electron 配置
```

### 通信架构

```
Vue 渲染层 (UI)
    ↓ IPC (window.electronAPI)
Electron 主进程 (Node.js)
    ├── 米画师抓取 (BrowserWindow)
    └── HTTP → Python Flask
                ├── DDL 计算
                └── SQLite 数据库
```

**IPC 调用示例：**

```ts
// Vue 中调用
const data = await window.electronAPI.mhsCaptureInit("https://www.mihuashi.com/login");
const result = await window.electronAPI.backendFetch("/api/ddl");
```

## 页面基本设计

框架使用侧边栏左右布局, 左边menu, 右边内容
大日历页 + 企划卡片列表

### 左侧菜单

1. 上方是菜单项
2. 下方是即将截稿的企划提醒信息,标红提醒(企划有部分是口头约定截稿日,用户可以自己设定)
3.

### 日历页

1. 基础日历布局, 可选月日历,年日历
2. 日历格可点击, 自动跳转至卡片列表对应日,展示对应企划
3. 日历格可悬浮, 显示当日有几个企划截稿等简略信息

### 企划卡片列表

1. 显示企划的基础信息,点击后可查看详细信息, 也可以直接跳转到官方网页
2. 支持按日期, 企划类型, 金额等筛选(前提是数据要能爬取到), 按平台类型筛选
3. 卡片支持拖拽事件,拖到垃圾桶,收藏夹等(快速迭代期先不做)
