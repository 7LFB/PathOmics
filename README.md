# Pathology AI Tutorial

一个以病理任务为主线的学习型仓库：从真实临床问题出发，串联数据处理、模型训练、病理组学分析与任务落地。

主线流程：

数据输入 -> 数据预处理 -> 深度学习特征提取 -> 病理组学分析 -> 下游任务（检测、分级、预后、突变、疗效）

## 学习路线（任务驱动）

1. 入门基础：[01_Introduction](01_Introduction/README.md)
2. 数据处理：[02_Data_Processing](02_Data_Processing/README.md)
3. 深度学习：[03_Deep_Learning](03_Deep_Learning/README.md)
4. 病理组学：[04_Pathomics](04_Pathomics/README.md)
5. 下游任务建模与评估：[05_Downstream_Tasks](05_Downstream_Tasks/README.md)
6. 实战项目：[06_Projects](06_Projects/README.md)
7. 资源索引：[07_Resources](07_Resources/README.md)

## 维护揭榜项目和知识专题

- 揭榜项目卡片在 `docs/cards/projects/`，知识卡片在 `docs/cards/knowledge/`。每张卡片对应一个 Markdown 文件。
- 按现有文件的格式填写一级标题、摘要和元数据。项目卡片填写分类、详情地址、奖金、目标和周期。新增卡片时，在 `docs/challenges/` 或 `docs/knowledge/` 添加对应详情页。
- GitHub Pages 构建会自动生成卡片榜单。要本地预览，在仓库根目录运行 `python3 scripts/build_cards.py` 和 `python3 -m http.server --directory docs 8000`。
- 卡片热度为 GitHub Discussions 历史反应和 Cloudflare Workers 共享点赞之和。卡片的心形按钮可直接点赞或撤回。


## 发布共享点赞

1. 在 Cloudflare 账户启用 Workers 和 `workers.dev`。在 GitHub 仓库 Actions 配置中添加变量 `CLOUDFLARE_ACCOUNT_ID` 和 Secret `CLOUDFLARE_API_TOKEN`。令牌应限于目标 Cloudflare 账户的 Workers 部署权限。
2. 在 Actions 手动运行 `Deploy PathOmics votes Worker`。把部署输出的 Worker HTTPS 地址保存为 GitHub Actions 变量 `PATHOMICS_VOTES_URL`。
3. 手动运行 `Build and deploy PathOmics`。页面会在点赞后立即更新数字，并每 10 秒刷新其他访客的点赞。
