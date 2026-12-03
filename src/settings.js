module.exports = {
  /**
   * 侧边栏主题：theme-dark 深色 / theme-light 浅色 / theme-medical 医疗蓝 / theme-teal 青绿 / theme-sky 柔蓝 / theme-brand 深蓝(#2C569A)
   */
  sideTheme: 'theme-dark',

  /**
   * 主题颜色（与列表页主按钮一致）
   */
  theme: '#2563eb',

  /**
   * 是否系统布局配置
   */
  showSettings: false,

  /**
   * 菜单位置：侧边 side / 顶部 top
   */
  navPosition: 'side',

  /**
   * 是否显示 tagsView
   */
  tagsView: true,

  /**
   * 是否固定头部（顶部导航栏 + 标签栏滚动时保持置顶）
   */
  fixedHeader: true,

  /**
   * 是否显示 logo 图片（最终以服务端 sys.index.sidebarLogoEnabled 为准）
   */
  sidebarLogo: true,

  /**
   * 是否显示动态标题
   */
  dynamicTitle: false,

  /**
   * @type {string | array} 'production' | ['production', 'development']
   * @description Need show err logs component.
   * The default is only used in the production env
   * If you want to also use it in dev, you can pass ['production', 'development']
   */
  errorLog: 'production'
}
