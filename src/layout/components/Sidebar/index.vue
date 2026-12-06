<template>
  <div
    class="sidebar-hover-root"
    :class="{
      'has-logo': reserveLogoSlot,
      'is-collapse': isCollapse,
      'is-dark': sideTheme === 'theme-dark',
      'is-light': sideTheme === 'theme-light' || sideTheme === 'theme-sky',
      'is-medical': sideTheme === 'theme-medical',
      'is-teal': sideTheme === 'theme-teal',
      'is-sky': sideTheme === 'theme-sky',
      'is-navy': sideTheme === 'theme-navy',
      'is-brand': sideTheme === 'theme-brand'
    }"
    :style="sidebarStyle"
  >
    <!-- 参数 0：隐藏图片但保留 84px 占位，菜单不顶上去 -->
    <logo v-if="reserveLogoSlot" :collapse="isCollapse" :show-image="showLogoImage" />
    <el-scrollbar wrap-class="scrollbar-wrapper" class="sidebar-hover-scroll">
      <div ref="navList" class="hover-nav-list">
        <div
          class="hover-nav-active-bg"
          :class="{ 'is-ready': activeBgReady, 'is-visible': activeBg.visible }"
          :style="activeBgStyle"
        />
        <div
          v-for="(item, index) in firstLevelMenus"
          :key="navItemKey(item, index)"
          ref="navItems"
          class="hover-nav-item"
          :class="{
            'is-active': isNavActive(item),
            'is-open': hoverKey === navItemKey(item, index),
            'is-leaf': isNavLeaf(item)
          }"
          @mouseenter="onNavEnter(item, index, $event)"
          @mouseleave="onNavLeave"
          @click="onItemClick(item, index, $event)"
        >
          <svg-icon v-if="menuIcon(item)" :icon-class="menuIcon(item)" class="hover-nav-icon" />
          <span v-show="!isCollapse" class="hover-nav-title">{{ menuTitle(item) }}</span>
          <i v-if="!isNavLeaf(item) && !isCollapse" class="el-icon-arrow-right hover-nav-arrow" />
        </div>
      </div>
    </el-scrollbar>
    <mega-menu-panel
      :visible="panelVisible"
      :groups="panelGroups"
      :heading="panelHeading"
      placement="right"
      :anchor-rect="anchorRect"
      @enter="onPanelEnter"
      @leave="onNavLeave"
      @navigated="closePanel"
    />
  </div>
</template>

<script>
import { mapGetters, mapState } from 'vuex'
import Logo from './Logo'
import MegaMenuPanel from '../MegaMenuPanel'
import hoverNav from '@/layout/mixin/hoverNav'
import { menuIcon, menuTitle } from '@/utils/nav-menu'
import variables from '@/assets/styles/variables.scss'
import { getConfigKey } from '@/api/system/config'

/** 参数键：0=隐藏侧栏顶部 Logo；1/2=显示对应打包图 */
const SIDEBAR_LOGO_CONFIG_KEY = 'sys.index.sidebarLogo'

export default {
  name: 'Sidebar',
  components: { Logo, MegaMenuPanel },
  mixins: [hoverNav],
  data() {
    return {
      // 与参数 sys.index.sidebarLogo 同步；0=藏图留白，1/2=显示对应图
      configSidebarLogo: '1',
      logoConfigLoaded: false,
      activeBgReady: false,
      activeBg: { top: 0, height: 48, visible: false }
    }
  },
  computed: {
    ...mapState(['settings']),
    ...mapGetters(['sidebarRouters', 'sidebar']),
    navRouters() {
      return this.sidebarRouters
    },
    activeNavKey() {
      const menus = this.firstLevelMenus || []
      for (let i = 0; i < menus.length; i++) {
        if (this.isNavActive(menus[i])) {
          return this.navItemKey(menus[i], i)
        }
      }
      return null
    },
    activeBgStyle() {
      return {
        transform: `translate3d(0, ${this.activeBg.top}px, 0)`,
        height: `${this.activeBg.height}px`
      }
    },
    /** 布局「显示 Logo」：控制是否保留顶部 Logo 槽位 */
    reserveLogoSlot() {
      return !!this.$store.state.settings.sidebarLogo
    },
    /** 参数非 0 时才画图片；0 时槽位仍在、图片不显示 */
    showLogoImage() {
      if (!this.logoConfigLoaded) {
        return true
      }
      return String(this.configSidebarLogo) !== '0'
    },
    variables() {
      return variables
    },
    isCollapse() {
      return !this.sidebar.opened
    },
    sideTheme() {
      return this.settings.sideTheme || 'theme-dark'
    },
    sidebarStyle() {
      if (this.sideTheme === 'theme-sky') {
        const start = this.variables.menuSkyGradientStart || '#EAF1FF'
        const mid = this.variables.menuSkyGradientMid || '#D6E4FF'
        const end = this.variables.menuSkyGradientEnd || '#B8CCF5'
        return {
          backgroundColor: mid,
          backgroundImage: `linear-gradient(180deg, ${start} 0%, ${mid} 48%, ${end} 100%)`
        }
      }
      if (this.sideTheme === 'theme-medical') {
        return {
          backgroundColor: this.variables.menuMedicalBackground,
          backgroundImage: 'linear-gradient(180deg, #0e5a86 0%, #0c4a6e 50%, #083552 100%)'
        }
      }
      if (this.sideTheme === 'theme-teal') {
        return {
          backgroundColor: this.variables.menuTealBackground,
          backgroundImage: 'linear-gradient(180deg, #148f85 0%, #0f766e 50%, #0b5c56 100%)'
        }
      }
      if (this.sideTheme === 'theme-navy') {
        return {
          backgroundColor: this.variables.menuNavyBackground || '#2C569A',
          backgroundImage: 'linear-gradient(180deg, #3A6BB0 0%, #2C569A 50%, #234780 100%)'
        }
      }
      if (this.sideTheme === 'theme-brand') {
        return {
          backgroundColor: this.variables.menuBrandBackground || '#2C569A',
          backgroundImage: 'none'
        }
      }
      if (this.sideTheme === 'theme-dark') {
        return {
          backgroundColor: this.variables.menuBackground,
          backgroundImage: 'linear-gradient(180deg, #243044 0%, #1c2430 55%, #151b24 100%)'
        }
      }
      return {
        backgroundColor: this.variables.menuLightBackground,
        backgroundImage: 'none'
      }
    }
  },
  watch: {
    activeNavKey() {
      this.$nextTick(() => this.syncActiveBg())
    },
    isCollapse() {
      this.$nextTick(() => this.syncActiveBg())
    },
    firstLevelMenus() {
      this.$nextTick(() => this.syncActiveBg())
    }
  },
  created() {
    this.loadSidebarLogoConfig()
  },
  mounted() {
    this.$nextTick(() => {
      this.syncActiveBg()
      requestAnimationFrame(() => {
        this.activeBgReady = true
      })
    })
    window.addEventListener('resize', this.syncActiveBg)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.syncActiveBg)
  },
  methods: {
    menuIcon,
    menuTitle,
    syncActiveBg() {
      const items = this.$refs.navItems
      if (!items) {
        this.activeBg = { ...this.activeBg, visible: false }
        return
      }
      const list = Array.isArray(items) ? items : [items]
      const activeEl = list.find(el => el && el.classList && el.classList.contains('is-active'))
      if (!activeEl) {
        this.activeBg = { ...this.activeBg, visible: false }
        return
      }
      this.activeBg = {
        top: activeEl.offsetTop,
        height: activeEl.offsetHeight,
        visible: true
      }
    },
    readConfigValue(res) {
      if (!res) return ''
      // success(String) → 值在 msg；success(Object) → 值在 data
      const data = res.data
      if (data != null && data !== true && String(data).trim() !== '') {
        return String(data).trim()
      }
      const msg = res.msg
      if (msg != null && msg !== '操作成功' && String(msg).trim() !== '') {
        return String(msg).trim()
      }
      return ''
    },
    loadSidebarLogoConfig() {
      getConfigKey(SIDEBAR_LOGO_CONFIG_KEY).then(res => {
        const v = this.readConfigValue(res)
        this.configSidebarLogo = (v === '0' || v === '1' || v === '2') ? v : '1'
        this.logoConfigLoaded = true
      }).catch(() => {
        this.configSidebarLogo = '1'
        this.logoConfigLoaded = true
      })
    },
    onItemClick(item, index, evt) {
      if (this.isNavLeaf(item)) {
        this.goLeaf(item)
        return
      }
      if (this.$store.state.app.device === 'mobile') {
        this.onNavEnter(item, index, evt)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.sidebar-hover-root {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.sidebar-hover-scroll {
  flex: 1;
  height: auto;
}

.hover-nav-list {
  position: relative;
  padding: 10px 0 24px;
}

.hover-nav-active-bg {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 48px;
  z-index: 0;
  pointer-events: none;
  opacity: 0;
  border-radius: 0;
  will-change: transform, height;
}

.hover-nav-active-bg.is-visible {
  opacity: 1;
}

.hover-nav-active-bg.is-ready {
  transition:
    transform 0.52s cubic-bezier(0.22, 1.55, 0.36, 1),
    height 0.45s cubic-bezier(0.22, 1.45, 0.36, 1),
    opacity 0.2s ease;
}

.hover-nav-active-bg::before {
  content: '';
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 3px;
  border-radius: 0 2px 2px 0;
  background: var(--current-color, #2563eb);
}

.hover-nav-item {
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 18px 0 20px;
  margin: 0;
  border-radius: 0;
  cursor: pointer;
  user-select: none;
  font-size: 16px;
  font-weight: 400;
  position: relative;
  z-index: 1;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.hover-nav-icon {
  flex-shrink: 0;
  margin-right: 10px;
  font-size: 18px;
  width: 1em;
  height: 1em;
  background: none;
}

.hover-nav-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 16px;
  line-height: 24px;
  letter-spacing: 0.02em;
}

.hover-nav-arrow {
  flex-shrink: 0;
  font-size: 14px;
}

.is-dark .hover-nav-item {
  color: #c9d2dc;
}

.is-dark .hover-nav-icon,
.is-dark .hover-nav-arrow {
  color: #8b96a3;
}

.is-dark .hover-nav-item:hover,
.is-dark .hover-nav-item.is-open {
  background: #fff;
  color: var(--current-color, #2563eb);
}

.is-dark .hover-nav-item:hover .hover-nav-icon,
.is-dark .hover-nav-item:hover .hover-nav-arrow,
.is-dark .hover-nav-item.is-open .hover-nav-icon,
.is-dark .hover-nav-item.is-open .hover-nav-arrow {
  color: var(--current-color, #2563eb);
}

.is-dark .hover-nav-active-bg {
  background: #151b24;
}

.is-dark .hover-nav-item.is-active {
  background: transparent;
  color: #fff;
}

.is-dark .hover-nav-item.is-active .hover-nav-icon {
  color: var(--current-color, #2563eb);
}

.is-dark .hover-nav-item.is-active.is-open,
.is-dark .hover-nav-item.is-active:hover {
  background: #fff;
  color: var(--current-color, #2563eb);
}

.is-dark .hover-nav-item.is-active.is-open .hover-nav-icon,
.is-dark .hover-nav-item.is-active.is-open .hover-nav-arrow,
.is-dark .hover-nav-item.is-active:hover .hover-nav-icon,
.is-dark .hover-nav-item.is-active:hover .hover-nav-arrow {
  color: var(--current-color, #2563eb);
}

.is-light .hover-nav-item {
  color: #334155;
}

.is-light .hover-nav-icon,
.is-light .hover-nav-arrow {
  color: #64748b;
}

.is-light .hover-nav-item:hover,
.is-light .hover-nav-item.is-open {
  background: #f1f5f9;
  color: #0f172a;
}

.is-light .hover-nav-item:hover .hover-nav-icon,
.is-light .hover-nav-item.is-open .hover-nav-icon {
  color: var(--current-color, #2563eb);
}

.is-light .hover-nav-active-bg {
  background: #f8fafc;
}

.is-light .hover-nav-item.is-active {
  background: transparent;
  color: #0f172a;
}

.is-light .hover-nav-item.is-active .hover-nav-icon {
  color: var(--current-color, #2563eb);
}

.is-medical .hover-nav-item {
  color: #bae6fd;
}

.is-medical .hover-nav-icon,
.is-medical .hover-nav-arrow {
  color: #7dd3fc;
}

.is-medical .hover-nav-item:hover,
.is-medical .hover-nav-item.is-open {
  background: #fff;
  color: var(--current-color, #2563eb);
}

.is-medical .hover-nav-item:hover .hover-nav-icon,
.is-medical .hover-nav-item:hover .hover-nav-arrow,
.is-medical .hover-nav-item.is-open .hover-nav-icon,
.is-medical .hover-nav-item.is-open .hover-nav-arrow {
  color: var(--current-color, #2563eb);
}

.is-medical .hover-nav-active-bg {
  background: #082f49;
}

.is-medical .hover-nav-item.is-active {
  background: transparent;
  color: #fff;
}

.is-medical .hover-nav-item.is-active .hover-nav-icon {
  color: #7dd3fc;
}

.is-medical .hover-nav-item.is-active.is-open,
.is-medical .hover-nav-item.is-active:hover {
  background: #fff;
  color: var(--current-color, #2563eb);
}

.is-medical .hover-nav-item.is-active.is-open .hover-nav-icon,
.is-medical .hover-nav-item.is-active.is-open .hover-nav-arrow,
.is-medical .hover-nav-item.is-active:hover .hover-nav-icon,
.is-medical .hover-nav-item.is-active:hover .hover-nav-arrow {
  color: var(--current-color, #2563eb);
}

.is-teal .hover-nav-item {
  color: #ccfbf1;
}

.is-teal .hover-nav-icon,
.is-teal .hover-nav-arrow {
  color: #5eead4;
}

.is-teal .hover-nav-item:hover,
.is-teal .hover-nav-item.is-open {
  background: #fff;
  color: var(--current-color, #2563eb);
}

.is-teal .hover-nav-item:hover .hover-nav-icon,
.is-teal .hover-nav-item:hover .hover-nav-arrow,
.is-teal .hover-nav-item.is-open .hover-nav-icon,
.is-teal .hover-nav-item.is-open .hover-nav-arrow {
  color: var(--current-color, #2563eb);
}

.is-teal .hover-nav-active-bg {
  background: #115e59;
}

.is-teal .hover-nav-item.is-active {
  background: transparent;
  color: #fff;
}

.is-teal .hover-nav-item.is-active .hover-nav-icon {
  color: #5eead4;
}

.is-teal .hover-nav-item.is-active.is-open,
.is-teal .hover-nav-item.is-active:hover {
  background: #fff;
  color: var(--current-color, #2563eb);
}

.is-teal .hover-nav-item.is-active.is-open .hover-nav-icon,
.is-teal .hover-nav-item.is-active.is-open .hover-nav-arrow,
.is-teal .hover-nav-item.is-active:hover .hover-nav-icon,
.is-teal .hover-nav-item.is-active:hover .hover-nav-arrow {
  color: var(--current-color, #2563eb);
}

/* 深蓝 / 品牌蓝：默认白字；悬停/展开白底 + 主题色字，与右侧二级菜单纸面白底衔接 */
.is-navy .hover-nav-item,
.is-brand .hover-nav-item {
  color: #ffffff;
}

.is-navy .hover-nav-icon,
.is-navy .hover-nav-arrow,
.is-brand .hover-nav-icon,
.is-brand .hover-nav-arrow {
  color: #ffffff;
}

.is-navy .hover-nav-item:hover,
.is-navy .hover-nav-item.is-open,
.is-brand .hover-nav-item:hover,
.is-brand .hover-nav-item.is-open {
  background: #fff;
  color: var(--current-color, #2C569A);
}

.is-navy .hover-nav-item:hover .hover-nav-icon,
.is-navy .hover-nav-item:hover .hover-nav-arrow,
.is-navy .hover-nav-item.is-open .hover-nav-icon,
.is-navy .hover-nav-item.is-open .hover-nav-arrow,
.is-brand .hover-nav-item:hover .hover-nav-icon,
.is-brand .hover-nav-item:hover .hover-nav-arrow,
.is-brand .hover-nav-item.is-open .hover-nav-icon,
.is-brand .hover-nav-item.is-open .hover-nav-arrow {
  color: var(--current-color, #2C569A);
}

.is-navy .hover-nav-active-bg,
.is-brand .hover-nav-active-bg {
  background: #1E3F72;
}

.is-navy .hover-nav-item.is-active,
.is-brand .hover-nav-item.is-active {
  background: transparent;
  color: #fff;
}

.is-navy .hover-nav-item.is-active .hover-nav-icon,
.is-brand .hover-nav-item.is-active .hover-nav-icon {
  color: #fff;
}

/* 展开二级时优先生效白底主题色（覆盖 is-active 深蓝底） */
.is-navy .hover-nav-item.is-active.is-open,
.is-navy .hover-nav-item.is-active:hover,
.is-brand .hover-nav-item.is-active.is-open,
.is-brand .hover-nav-item.is-active:hover {
  background: #fff;
  color: var(--current-color, #2C569A);
}

.is-navy .hover-nav-item.is-active.is-open .hover-nav-icon,
.is-navy .hover-nav-item.is-active.is-open .hover-nav-arrow,
.is-navy .hover-nav-item.is-active:hover .hover-nav-icon,
.is-navy .hover-nav-item.is-active:hover .hover-nav-arrow,
.is-brand .hover-nav-item.is-active.is-open .hover-nav-icon,
.is-brand .hover-nav-item.is-active.is-open .hover-nav-arrow,
.is-brand .hover-nav-item.is-active:hover .hover-nav-icon,
.is-brand .hover-nav-item.is-active:hover .hover-nav-arrow {
  color: var(--current-color, #2C569A);
}

.is-sky .hover-nav-item {
  color: #1e3a5f;
}

.is-sky .hover-nav-icon,
.is-sky .hover-nav-arrow {
  color: #3b6ea5;
}

.is-sky .hover-nav-item:hover,
.is-sky .hover-nav-item.is-open {
  background: rgba(255, 255, 255, 0.55);
  color: #0f2744;
}

.is-sky .hover-nav-item:hover .hover-nav-icon,
.is-sky .hover-nav-item.is-open .hover-nav-icon {
  color: var(--current-color, #2563eb);
}

.is-sky .hover-nav-active-bg {
  background: rgba(255, 255, 255, 0.72);
}

.is-sky .hover-nav-item.is-active {
  background: transparent;
  color: #0f2744;
}

.is-sky .hover-nav-item.is-active .hover-nav-icon {
  color: var(--current-color, #2563eb);
}

.is-collapse .hover-nav-item {
  justify-content: center;
  padding: 0;
}

.is-collapse .hover-nav-icon {
  margin-right: 0;
}

.is-collapse .hover-nav-active-bg::before {
  top: 8px;
  bottom: 8px;
}
</style>
