# Volatility Mirage · 在线演示

这是 [课程项目源仓库](https://github.com/kang20071016/individual-project-Volatility-Mirage) 的浏览器版在线演示，保留真实研究样本、模拟筛选、图表、历史情景预测和“小股”研究助手，并加入独立的《Mirage Lab》研究所经营游戏。界面由原 Streamlit 项目移植到轻量页面与服务端 Worker，以提供可分享的网址。两套界面由同一份公开月度汇总数据构建，但实现方式不同。

## Mirage Lab 游戏

从首页进入 `/game`，可游玩 2023、2024、2025 年三个 12 个月章节。玩家经营研究团队与经费，每个月处理一张剧情事件卡，选择研究行动、板块范围和虚拟组合，写下对低波与高波差异的判断，再逐月揭晓历史结果。每季度有委托任务，结束后可下载年度研究日志。进度自动保存在本机浏览器的 `localStorage`。

游戏只在结果揭晓时读取对应月份的历史汇总收益；研究行动与团队升级不会修改收益。经营经费、信誉、人物与委托属于虚构游戏机制。研究评级主要依据研究积累与信誉，虚拟组合指数仅用于复盘。

## 数据与边界

`source-data/portfolio_monthly.csv` 复制自源仓库公开的 Tushare Pro 100 股探索样本汇总，不含个股原始数据。真实样本截至 2025 年 12 月。模拟口径不是真实 IVOL、下行波动率或规模权重；预测挑战只对历史 D1－D10 月度差值抽样，不预测实时指数或个股，也不用于交易决策。

## 构建

`node scripts/build-site.mjs` 会把 HTML、CSS、JS 和公开样本嵌入 `dist/server/index.js`。运行时 `DEEPSEEK_API_KEY` 只从托管环境的 secret 读取；源码和客户端都不含密钥。

`node scripts/validate-artifact.mjs` 检查 Worker 入口；`node scripts/smoke-game.mjs` 走通三个章节的 36 个回合和游戏页面路由。
