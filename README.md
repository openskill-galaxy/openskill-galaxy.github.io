# OpenSkill Galaxy · 开放技能星河

面向中文自学者的开源学习平台。60 个技能模块覆盖编程、计算机基础、数据与 AI 等方向，共有 189 门课程、378 节讲义、1,468 道题和 95 个案例。

## 开始学习

| 目标 | 入口 |
| --- | --- |
| 按方向、难度或可用时间找一讲 | [技能模块](https://openskill-galaxy.github.io/?page=%2Fmodules) |
| 按学习目标或岗位规划顺序 | [学习路径](https://openskill-galaxy.github.io/?page=%2Fpaths) |
| 练习实际编程和查询 | [7 道 Python 和 3 道 SQL 实作](https://openskill-galaxy.github.io/?page=%2Fmodules&activities=1) |
| 从一次指标核算推进到提交业务建议 | [数据分析项目](https://openskill-galaxy.github.io/module-data-analyst/?page=%2Fcases) |

首页显示这个浏览器最近读过的讲义，方便跨模块续学。模块内可以按章做题、到期复习、模拟考试、保存案例作品及收回 Markdown 评语。学习记录默认保存在浏览器里，可从导航栏导出和恢复备份。Appwrite 跨设备同步为可选功能。

首次联网打开并完成缓存后，可离线阅读该站点。Python 和 SQL 运行环境在第一次执行时加载，缓存完成后可离线重做。

## 本地开发

使用 Node.js 22 和锁文件里的依赖版本。主站依赖模块站点来打开讲义、题目和实作。同域联调使用工具仓库的预览服务。

```bash
npm ci
npm run dev
npm run build
node scripts/check-release-data.mjs
npm run preview
```

- `src/` 包含主站页面、组件、搜索和备份功能。
- `public/data/` 包含模块目录、路径、各项统计和公开搜索索引。
- 维护课程时先发布受影响的模块，再发布候选主站，并在公开域名复查。GitHub Actions 在 `main` 分支更新后部署到 Pages。[发布与校验指南](https://github.com/openskill-galaxy/openskill-galaxy-tools/blob/main/GITHUB_PAGES_DEPLOY_GUIDE.md)

[在线访问](https://openskill-galaxy.github.io/) · [模块模板](https://github.com/openskill-galaxy/module-template) · [维护工具](https://github.com/openskill-galaxy/openskill-galaxy-tools) · [MIT 许可](https://opensource.org/license/mit)
