import marks from './astryx-marks.json' with { type: 'json' }

const fallbackAvatars = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1463453091185-61582044d556?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1502685104226-ee32379fefbe?w=96&h=96&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=96&h=96&fit=crop&crop=faces',
]
const avatarSlots = [
  ['10%', '8%', -5], ['6%', '24%', 3], ['12%', '40%', -4], ['8%', '60%', 5], ['11%', '76%', -3], ['6%', '92%', 6],
  ['88%', '8%', 4], ['92%', '24%', -6], ['86%', '40%', 3], ['90%', '60%', -4], ['88%', '76%', 5], ['94%', '92%', -3],
]
const esc = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])

function icon(name) {
  if (name === 'FigmaLogo') return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12V4H8a4 4 0 0 0 0 8h4Zm0 0v8a4 4 0 1 0 4-4h-4Zm0-8h4a4 4 0 1 1 0 8h-4V4Zm0 8H8a4 4 0 1 0 4 4v-4Z"/></svg>'
  if (name === 'FileText') return '<svg class="community-icon--outline" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>'
  if (name === 'Scale') return '<svg class="community-icon--outline" viewBox="0 0 24 24" aria-hidden="true"><path d="m16 16 3-8 3 8a5 5 0 0 1-6 0ZM2 16l3-8 3 8a5 5 0 0 1-6 0ZM7 21h10M12 3v18M8 6h8M5 8l7-5 7 5"/></svg>'
  const mark = marks[name]
  if (!mark) return ''
  if (mark.nodes) {
    const nodes = mark.nodes.map(([tag, attrs]) => `<${tag}${Object.entries(attrs).map(([key, value]) => ` ${key}="${esc(value)}"`).join('')}/>`).join('')
    return `<svg viewBox="${mark.viewBox}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${nodes}</svg>`
  }
  return `<svg viewBox="${mark.viewBox}" fill="currentColor" aria-hidden="true">${mark.paths.map(path => `<path d="${esc(path)}"/>`).join('')}</svg>`
}

function image(src, alt, className = '') {
  return `<img class="${className}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`
}

export function communityPage({ english = false, repository = 'https://github.com/meta/astryx' } = {}) {
  const t = (zh, en) => english ? en : zh
  const wiki = repository + '/wiki'
  const channels = [
    ['GitHub Issues', t('提交错误与功能建议。团队每周查看，并尽快回复。', 'File bugs and feature requests. Triaged weekly with response within a few days.'), repository + '/issues', 'GitHubLogo'],
    ['Discord', t('加入实时讨论，提问、分享作品并交流想法。', 'Hang out in real time. Ask questions, share work, and trade ideas.'), 'https://discord.com/invite/XnsUcFykEP', 'DiscordLogo'],
    ['Facebook', t('关注公告、里程碑与社区动态。', 'Follow announcements, milestones, and community highlights.'), 'https://www.facebook.com/astryxdesign', 'FacebookLogo'],
    ['Instagram', t('浏览设计作品、幕后内容与视觉灵感。', 'See design work, behind-the-scenes, and visual inspiration.'), 'https://www.instagram.com/astryxdesign', 'InstagramLogo'],
    ['Threads', t('参与讨论并及时了解更新。', 'Join the conversation and keep up with updates.'), 'https://www.threads.com/@astryxdesign', 'ThreadsLogo'],
    ['X', t('关注发布、设计笔记与幕后内容。', 'Follow release notes, design notes, and behind-the-scenes.'), 'https://x.com/Astryxdesign', 'XLogo'],
  ]
  const steps = [
    [t('分享提案', 'Share a proposal'), t('描述遇到的问题和希望的改动。我们会在一周内回复。', 'Describe the problem and what you think should change. We respond within a week.')],
    [t('一起打磨', 'Shape it together'), t('共同探索研究、使用场景和设计方案，找到合适的方向。', 'Explore research, use cases, and design options together until the right shape becomes clear.')],
    [t('实验性交付', 'Ship it experimentally'), t('新组件先进入 @astryxdesign/lab，让团队和真实用户检验。', 'New components ship in @astryxdesign/lab first, where the team and users put them through their paces.')],
    [t('正式发布', 'Make it official'), t('经过验证和完善后，功能会进入 @astryxdesign/core。', 'Once battle-tested and refined, work graduates into @astryxdesign/core.')],
  ]
  const startPaths = [
    [t('修复错误', 'Fix a bug'), t('发现问题？先提交 issue 确认，再附清晰复现步骤提交改动。', 'Spot something broken? File an issue, then submit a change with a clear reproduction.'), repository + '/issues/new?template=bug.yml', t('约 2 小时', '~2 hours'), '/astryx-assets/moody-working-horizontal-1.png', t('工作中的界面', 'Work in progress')],
    [t('改进文档', 'Improve the docs'), t('修正笔误、改进示例并补齐内容。改动会检查准确性和清晰度。', 'Fix typos, improve examples, and fill gaps. Changes are reviewed for correctness and clarity.'), repository + '/issues/new/choose', t('约 30 分钟', '~30 min'), '/astryx-assets/light-working-horizontal-1.png', t('文档设计素材', 'Documentation artwork')],
    [t('添加模板', 'Add a template'), t('用真实场景展示组件。模板也为开发者和 LLM 提供学习示例。', 'Show components in realistic context. Templates help both people and LLMs learn.'), wiki + '/Contributing-Templates', t('约半天', '~half day'), '/previews/dashboard-comparison.webp', t('仪表盘模板预览', 'Dashboard template preview')],
    [t('构建主题', 'Build a theme'), t('通过 defineTheme() 调整令牌、组件样式和模式切换。', 'Control tokens, component styles, and mode switching with defineTheme().'), '/docs/theming/', t('约 1 天', '~1 day'), '/astryx-assets/theme-picker/theme-matcha-picker.png', t('Matcha 主题预览', 'Matcha theme preview')],
  ]
  const resources = [
    [t('贡献', 'Contributing'), [
      [t('贡献指南', 'Contributing Guide'), t('了解完整流程、接收范围和提案审核方式。', 'The full process, what we accept, and how proposals are reviewed.'), wiki + '/Contributing', 'FileText'],
      [t('使用 AI 参与贡献', 'Contributing with AI'), t('了解如何按 Astryx 规范使用 AI 助手。', 'Use AI assistants effectively within Astryx conventions.'), wiki + '/Contributing-with-AI-Assistants', 'FileText'],
      [t('开发环境', 'Dev Setup'), t('克隆、安装、构建并在本地运行 Storybook。', 'Clone, install, build, and run Storybook locally.'), '/docs/quick-start/', 'FileText'],
      [t('API 规范', 'API Conventions'), t('了解 Astryx 组件的命名、形状与组合方式。', 'How Astryx components are named, shaped, and composed.'), wiki + '/API-Conventions', 'FileText'],
      [t('API 仲裁', 'API Arbitration'), t('了解如何通过 vibe testing 解决设计分歧。', 'How design disagreements are settled through vibe testing.'), wiki + '/API-Arbitration', 'FileText'],
    ]],
    [t('设计', 'Design'), [
      [t('Astryx 设计库', 'Astryx Library'), t('Meta 官方 Figma 组件库。', 'Official Figma library, by Meta.'), 'https://www.figma.com/community/file/1659998707120781098', 'FigmaLogo'],
      [t('Astryx for Figma', 'Astryx for Figma'), t('由 AItoPeople 社区制作。', 'Community-built by AItoPeople.'), 'https://www.figma.com/community/file/1655939158795671259/astryx-for-figma', 'FigmaLogo'],
      [t('Astryx Design System for Figma v0.1', 'Astryx Design System for Figma v0.1'), t('由 Adrian Stefan 社区制作。', 'Community-built by Adrian Stefan.'), 'https://www.figma.com/community/file/1661363854016665156/astryx-design-system-for-figma-v0-1', 'FigmaLogo'],
    ]],
    [t('交流', 'Communications'), channels],
    [t('法律', 'Legal'), [
      [t('行为准则', 'Code of Conduct'), t('尊重协作的标准以及问题反馈处理方式。', 'Our standards for respectful collaboration and how reports are handled.'), repository + '/blob/main/CODE_OF_CONDUCT.md', 'Scale'],
      [t('MIT 许可证', 'MIT License'), t('Astryx 采用 MIT 许可证开放使用。', 'Astryx is open source under the MIT License.'), repository + '/blob/main/LICENSE', 'Scale'],
    ]],
  ]
  const logo = icon('AstryxLogo')
  const avatarLayer = avatarSlots.map(([top, left, rotate], index) => `<img class="community-wall__avatar" src="${fallbackAvatars[index]}" alt="" aria-hidden="true" loading="lazy" decoding="async" style="--avatar-top:${top};--avatar-left:${left};--avatar-rotate:${rotate}deg">`).join('')
  const resourceColumns = resources.map(([label, items]) => `<section class="community-resource-group"><h3>${esc(label)}</h3><div class="community-resource-list">${items.map(([title, description, href, iconName]) => {
    const external = href.startsWith('http')
    return `<a class="community-resource" href="${esc(href)}"${external ? ' target="_blank" rel="noreferrer"' : ''}><span class="community-resource__icon">${icon(iconName)}</span><span class="community-resource__copy"><strong>${esc(title)}</strong><span>${esc(description)}</span></span></a>`
  }).join('')}</div></section>`).join('')
  const contributionCards = startPaths.map(([title, description, href, effort, src, alt]) => `<a class="community-start-card" href="${esc(href)}"><h3>${esc(title)}</h3><p>${esc(description)}</p><span class="community-start-card__effort">${esc(effort)}</span>${image(src, alt, 'community-start-card__image')}</a>`).join('')
  const processSteps = steps.map(([title, description], index) => `<li class="community-step"><span class="community-step__number">${String(index + 1).padStart(2, '0')}</span><div><h3>${esc(title)}</h3><p>${esc(description)}</p></div></li>`).join('')

  return `<main id="main" class="wide community-page">
    <div class="community-sections">
      <section class="community-hero" aria-labelledby="community-title">
        <div class="community-hero__row"><div class="community-hero__text"><h1 id="community-title">${t('与我们一起构建', 'Build with us')}</h1><p>${t('设计师和工程师一起塑造 Astryx。加入这个友好的社区，共同完善设计系统。', 'A friendly community of designers and engineers shaping the system together.')}</p></div><div class="community-hero__actions"><a class="community-button community-button--secondary" href="${repository}/issues">${t('浏览 Issues', 'Browse Issues')}</a><a class="community-button community-button--primary" href="${wiki}/Contributing">${t('开始贡献', 'Start Contributing')}</a></div></div>
        <article class="community-wall"><div class="community-wall__avatars" aria-hidden="true">${avatarLayer}</div><div class="community-wall__center"><span class="community-wall__wordmark" role="img" aria-label="Astryx">${logo}</span><p>${t('设计师与工程师正在共同构建 Astryx。', 'A growing community of designers and engineers ship Astryx together.')}<br>${t('下一个名字也可以是你。', 'Your name could be next.')}</p><a href="${repository}/graphs/contributors" target="_blank" rel="noreferrer">${t('查看贡献者', 'See contributors')}</a></div></article>
      </section>
      <section class="community-contribute" aria-labelledby="community-contribute-title">
        <div class="community-process"><header><h2 id="community-contribute-title">${t('我们如何一起构建', 'How we build together')}</h2><p>${t('为 Astryx 贡献，就是为整个系统贡献。每一步都有清晰的入口，你始终知道接下来会发生什么。', 'Contributing to Astryx means contributing to the system, not a single component. Each step has a clear gate, so you know what comes next.')}</p></header><ol>${processSteps}</ol></div>
        <div class="community-start-grid" aria-label="${t('开始贡献的方式', 'Ways to get started')}">${contributionCards}</div>
      </section>
      <section class="community-resources" aria-labelledby="community-resources-title"><h2 id="community-resources-title">${t('资源', 'Resources')}</h2><div>${resourceColumns}</div></section>
    </div>
  </main>`
}
