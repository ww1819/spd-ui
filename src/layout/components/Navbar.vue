<template>
  <div class="navbar" :class="navbarThemeClass" :style="navbarThemeStyle">
    <hamburger v-if="navPosition === 'side'" id="hamburger-container" :is-active="sidebar.opened" class="hamburger-container" @toggleClick="toggleSideBar" />
    <el-tooltip content="刷新当前页面" effect="dark" placement="bottom" :open-delay="5000">
      <div
        id="navbar-refresh"
        class="navbar-refresh-container"
        role="button"
        tabindex="0"
        @click="refreshCurrentPage"
        @keyup.enter="refreshCurrentPage"
      >
        <i class="el-icon-refresh-right" />
      </div>
    </el-tooltip>

    <breadcrumb id="breadcrumb-container" class="breadcrumb-container" v-if="navPosition === 'side'"/>
    <top-nav id="topmenu-container" class="topmenu-container" v-if="navPosition === 'top'"/>

    <div class="right-menu">
      <template v-if="device!=='mobile'">
        <!-- 组织机构显示框 -->
        <div class="organization-wrapper">
          <span class="organization-label">组织机构：</span>
          <span class="organization-name">{{ displayOrgName }}</span>
        </div>

        <search id="header-search" class="right-menu-item" />

<!--        <el-tooltip content="源码地址" effect="dark" placement="bottom">-->
<!--          <ruo-yi-git id="ruoyi-git" class="right-menu-item hover-effect" />-->
<!--        </el-tooltip>-->

<!--        <el-tooltip content="文档地址" effect="dark" placement="bottom">-->
<!--          <ruo-yi-doc id="ruoyi-doc" class="right-menu-item hover-effect" />-->
<!--        </el-tooltip>-->

        <!-- 消息提醒：点击铃铛直接打开弹窗；角标为未处理合计，不改变铃铛字号 -->
        <div class="right-menu-item hover-effect message-reminder-bell" @click="openMessageReminderModal">
          <i class="el-icon-bell"></i>
          <span
            v-if="messageReminderBadgeTotal > 0"
            class="message-reminder-bell-badge"
          >{{ messageReminderBadgeTotal > 99 ? '99+' : messageReminderBadgeTotal }}</span>
        </div>

        <screenfull id="screenfull" class="right-menu-item hover-effect" />

<!--        <el-tooltip content="布局大小" effect="dark" placement="bottom">-->
        <!--          <size-select id="size-select" class="right-menu-item hover-effect" />-->
        <!--        </el-tooltip>-->

      </template>

      <!-- 客服 -->
      <el-tooltip content="客服" effect="dark" placement="bottom">
        <div class="kefu-button right-menu-item hover-effect" @click="showKefuDialog">
          <i class="el-icon-service"></i>
        </div>
      </el-tooltip>

      <!-- 系统版本信息按钮 -->
      <el-tooltip content="系统版本信息" effect="dark" placement="bottom">
        <div class="version-button right-menu-item hover-effect" @click="showVersionDialog">
          <i class="el-icon-more"></i>
        </div>
      </el-tooltip>

      <el-dropdown class="avatar-container right-menu-item hover-effect" trigger="click">
        <div class="avatar-wrapper">
          <span class="user-nickname">{{ nickName || name }}</span>
          <i class="el-icon-caret-bottom" />
        </div>
        <el-dropdown-menu slot="dropdown">
          <router-link to="/user/profile">
            <el-dropdown-item>个人中心</el-dropdown-item>
          </router-link>
          <el-dropdown-item @click.native="setting = true">
            <span>布局设置</span>
          </el-dropdown-item>
          <el-dropdown-item @click.native="createLoginShortcut">
            <span>创建快捷</span>
          </el-dropdown-item>
          <el-dropdown-item divided @click.native="logout">
            <span>退出登录</span>
          </el-dropdown-item>
        </el-dropdown-menu>
      </el-dropdown>
    </div>

    <!-- Chrome 创建快捷方式引导（网页无法直接打开系统「创建此页面的快捷方式」弹窗） -->
    <el-dialog
      :visible.sync="shortcutGuideVisible"
      width="480px"
      append-to-body
      :show-close="false"
      custom-class="shortcut-guide-dialog"
    >
      <span slot="title" class="dialog-title">
        <span>创建桌面快捷方式</span>
        <el-button type="text" class="dialog-close-btn" @click="shortcutGuideVisible = false">关闭</el-button>
      </span>
      <div class="shortcut-guide">
        <p class="shortcut-guide-lead">浏览器暂未给出一键安装提示。请先 <b>Ctrl+F5 强制刷新</b> 后再点一次「创建快捷」；若仍无系统弹窗，请按 Chrome 菜单手动创建：</p>
        <ol class="shortcut-guide-steps">
          <li>点击浏览器右上角 <b>⋮</b></li>
          <li>选择 <b>保存并分享</b> → <b>创建快捷方式</b></li>
          <li>在弹出窗口中确认名称后点击 <b>创建</b></li>
        </ol>
        <p class="shortcut-guide-tip">此方式与 Chrome 原生桌面快捷方式相同（在 Chrome 中打开），不是下载文件。</p>
        <div class="shortcut-guide-actions">
          <el-button type="primary" size="small" class="spd-btn spd-btn--primary" :loading="shortcutCreating" @click="retryCreateShortcut">再试一次</el-button>
        </div>
      </div>
    </el-dialog>

    <!-- 客服对话框 -->
    <el-dialog
      :visible.sync="kefuDialogVisible"
      width="560px"
      append-to-body
      :show-close="false"
      custom-class="kefu-service-dialog"
    >
      <span slot="title" class="dialog-title">
        <span>客服</span>
        <el-button type="text" class="dialog-close-btn" @click="kefuDialogVisible = false">关闭</el-button>
      </span>
      <div class="kefu-panel">
        <div class="kefu-main">
          <div class="kefu-phones">
            <div class="kefu-phone-card kefu-phone-tech">
              <div class="kefu-phone-label">客服技术电话</div>
              <div class="kefu-phone-num">{{ kefuTechPhone || '—' }}</div>
            </div>
            <div class="kefu-phone-card kefu-phone-biz">
              <div class="kefu-phone-label">客服商务电话</div>
              <div class="kefu-phone-num">{{ kefuBizPhone || '—' }}</div>
            </div>
          </div>
          <div class="kefu-qr-wrap">
            <div class="kefu-qr-caption">微信扫码咨询客服</div>
            <img class="kefu-qr-img" :src="kefuQrDisplaySrc" alt="微信客服二维码" />
          </div>
        </div>
        <div class="kefu-cta">企业微信·微信客服</div>
      </div>
    </el-dialog>

    <!-- 系统版本信息对话框 -->
    <el-dialog
      :visible.sync="versionDialogVisible"
      width="500px"
      append-to-body
      :show-close="false"
    >
      <span slot="title" class="dialog-title">
        <span>系统版本信息</span>
        <el-button type="text" class="dialog-close-btn" @click="versionDialogVisible = false">关闭</el-button>
      </span>
      <div class="version-info">
        <div class="version-item">
          <span class="version-label">系统名称：</span>
          <span class="version-value">医疗物资管理系统</span>
        </div>
        <div class="version-item">
          <span class="version-label">后端应用：</span>
          <span class="version-value">{{ backendAppName || '—' }}</span>
        </div>
        <div class="version-item">
          <span class="version-label">前端版本：</span>
          <span class="version-value">v{{ frontendVersion }}（构建 {{ frontendBuildLabel }}）</span>
        </div>
        <div class="version-item">
          <span class="version-label">后端版本：</span>
          <span class="version-value">v{{ backendVersion || '—' }}{{ backendBuildTime ? '（部署 ' + backendBuildTime + '）' : '' }}</span>
        </div>
        <div class="version-item">
          <span class="version-label">版权所有：</span>
          <span class="version-value">© 石家庄艾思普特科技有限公司 版本所有</span>
        </div>
        <div class="version-item version-about">
          <span class="version-label">关于版本：</span>
          <span class="version-value">医疗物资管理系统受国家计算机软件著作权保护，未经官网正规渠道授权擅自使用、以及直接对产品二次出售的，我们将保留追究法律责任的权利。</span>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { mapGetters } from 'vuex'
import Breadcrumb from '@/components/Breadcrumb'
import TopNav from '@/components/TopNav'
import Hamburger from '@/components/Hamburger'
import Screenfull from '@/components/Screenfull'
import SizeSelect from '@/components/SizeSelect'
import Search from '@/components/HeaderSearch'
import RuoYiGit from '@/components/RuoYi/Git'
import RuoYiDoc from '@/components/RuoYi/Doc'
import { listConfig, getConfigKey } from '@/api/system/config'
import { getAppVersion } from '@/api/common/version'
import { promptDesktopShortcut } from '@/utils/desktopShortcut'
import variables from '@/assets/styles/variables.scss'
import kefuQrFallbackImg from '@/assets/images/kefu-wechat-qr.png'

const TOP_DARK_THEMES = ['theme-dark', 'theme-medical', 'theme-teal', 'theme-navy', 'theme-brand']
const KEFU_DEFAULT_TECH = '0000-00000000'
const KEFU_DEFAULT_BIZ = '00000000000'

export default {
  components: {
    Breadcrumb,
    TopNav,
    Hamburger,
    Screenfull,
    SizeSelect,
    Search,
    RuoYiGit,
    RuoYiDoc
  },
  data() {
    return {
      // 参数设置第七条参数值（机构单位）
      organizationUnit: '',
      // 系统版本信息对话框显示状态
      versionDialogVisible: false,
      kefuDialogVisible: false,
      kefuQrFallbackImg,
      kefuQrUrl: '',
      kefuTechPhone: KEFU_DEFAULT_TECH,
      kefuBizPhone: KEFU_DEFAULT_BIZ,
      shortcutGuideVisible: false,
      shortcutCreating: false,
      backendAppName: '',
      backendVersion: '',
      backendBuildTime: ''
    }
  },
  computed: {
    ...mapGetters([
      'sidebar',
      'avatar',
      'device',
      'name',
      'nickName',
      'roles',
      'messageReminderKeys',
      'customerName'
    ]),
    /** 平台超级管理员：顶栏组织机构留空 */
    isPlatformAdmin() {
      if (this.name === 'admin') return true
      const roles = this.roles || []
      return roles.includes('admin')
    },
    displayOrgName() {
      if (this.isPlatformAdmin) return ''
      return this.customerName || this.organizationUnit || ''
    },
    /** 参数键值3 优先；未配置时回落内置默认二维码 */
    kefuQrDisplaySrc() {
      const url = String(this.kefuQrUrl || '').trim()
      if (!url) return this.kefuQrFallbackImg
      if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url
      const base = process.env.VUE_APP_BASE_API || ''
      return url.startsWith('/') ? base + url : base + '/' + url
    },
    setting: {
      get() {
        return this.$store.state.settings.showSettings
      },
      set(val) {
        this.$store.dispatch('settings/changeSetting', {
          key: 'showSettings',
          value: val
        })
      }
    },
    navPosition: {
      get() {
        return this.$store.state.settings.navPosition
      }
    },
    sideTheme() {
      return this.$store.state.settings.sideTheme || 'theme-dark'
    },
    isTopNav() {
      return this.navPosition === 'top'
    },
    navbarThemeClass() {
      if (!this.isTopNav) return {}
      const key = String(this.sideTheme || '').replace(/^theme-/, '') || 'dark'
      return {
        'is-top-themed': true,
        'is-top-dark': TOP_DARK_THEMES.indexOf(this.sideTheme) !== -1,
        'is-top-light': TOP_DARK_THEMES.indexOf(this.sideTheme) === -1,
        ['is-top-' + key]: true
      }
    },
    navbarThemeStyle() {
      if (!this.isTopNav) return {}
      const v = variables || {}
      if (this.sideTheme === 'theme-sky') {
        const start = v.menuSkyGradientStart || '#EAF1FF'
        const mid = v.menuSkyGradientMid || '#D6E4FF'
        const end = v.menuSkyGradientEnd || '#B8CCF5'
        return {
          backgroundColor: mid,
          backgroundImage: `linear-gradient(90deg, ${start} 0%, ${mid} 48%, ${end} 100%)`
        }
      }
      if (this.sideTheme === 'theme-medical') {
        return {
          backgroundColor: v.menuMedicalBackground || '#0c4a6e',
          backgroundImage: 'linear-gradient(90deg, #0e5a86 0%, #0c4a6e 50%, #083552 100%)'
        }
      }
      if (this.sideTheme === 'theme-teal') {
        return {
          backgroundColor: v.menuTealBackground || '#0f766e',
          backgroundImage: 'linear-gradient(90deg, #148f85 0%, #0f766e 50%, #0b5c56 100%)'
        }
      }
      if (this.sideTheme === 'theme-navy') {
        return {
          backgroundColor: v.menuNavyBackground || '#2C569A',
          backgroundImage: 'linear-gradient(90deg, #3A6BB0 0%, #2C569A 50%, #234780 100%)'
        }
      }
      if (this.sideTheme === 'theme-brand') {
        return {
          backgroundColor: v.menuBrandBackground || '#2C569A',
          backgroundImage: 'none'
        }
      }
      if (this.sideTheme === 'theme-dark') {
        return {
          backgroundColor: v.menuBackground || '#1c2430',
          backgroundImage: 'linear-gradient(90deg, #243044 0%, #1c2430 55%, #151b24 100%)'
        }
      }
      return {
        backgroundColor: '#fff',
        backgroundImage: 'none'
      }
    },
    frontendVersion() {
      return process.env.VUE_APP_VERSION || '—'
    },
    frontendBuildLabel() {
      return this.formatVersionTime(process.env.VUE_APP_BUILD_TIME)
    },
    messageReminderBadgeTotal() {
      return Number(this.$store.state.app.messageReminderBadgeTotal) || 0
    }
  },
  methods: {
    /** 点击铃铛：直接打开消息提醒弹窗（按授权定位首个分类） */
    openMessageReminderModal() {
      const keys = this.messageReminderKeys
      const order = ['warehouse', 'department', 'data']
      const allowed = keys == null
        ? order.slice()
        : order.filter(k => Array.isArray(keys) && keys.includes(k))
      const category = allowed.length ? allowed[0] : 'warehouse'
      this.$store.dispatch('app/openWarehouseReminder', { category })
    },
    toggleSideBar() {
      this.$store.dispatch('app/toggleSideBar')
    },
    /** 刷新当前页（与页签右键「刷新页面」同一套 keep-alive 重建逻辑） */
    refreshCurrentPage() {
      if (this.$tab && typeof this.$tab.refreshPage === 'function') {
        this.$tab.refreshPage()
        return
      }
      this.$router.go(0)
    },
    /**
     * 创建 Chrome 桌面快捷方式（非下载文件）。
     * 能唤起浏览器安装提示则直接弹出；否则显示菜单引导。
     */
    async createLoginShortcut() {
      if (this.shortcutCreating) return
      this.shortcutCreating = true
      try {
        const outcome = await promptDesktopShortcut()
        if (outcome === 'accepted') {
          this.shortcutGuideVisible = false
          this.$modal.msgSuccess('已创建桌面快捷方式')
          return
        }
        if (outcome === 'dismissed') {
          this.shortcutGuideVisible = false
          return
        }
        this.shortcutGuideVisible = true
      } finally {
        this.shortcutCreating = false
      }
    },
    retryCreateShortcut() {
      this.createLoginShortcut()
    },
    async logout() {
      this.$confirm('确定退出当前账户吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        this.$store.dispatch('LogOut').then(() => {
          location.href = '/index';
        })
      }).catch(() => {});
    },
    // 兜底：未带出租户名时，读 sys.hospital.name（后端已映射为当前组织机构名称）；超管不读
    getOrganizationUnit() {
      if (this.isPlatformAdmin) {
        this.organizationUnit = ''
        return
      }
      if (this.customerName) {
        this.organizationUnit = this.customerName
        return
      }
      listConfig({ configKey: 'sys.hospital.name' }).then(response => {
        const rows = response.rows || []
        const hit = rows.find(r => r && r.configKey === 'sys.hospital.name') || rows[0]
        this.organizationUnit = (hit && hit.configValue) || ''
      }).catch(() => {
        this.organizationUnit = ''
      })
    },
    formatVersionTime(iso) {
      if (!iso) return '—'
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) return String(iso)
      return d.toLocaleString('zh-CN', { hour12: false })
    },
    async loadBackendVersion() {
      this.backendAppName = ''
      this.backendVersion = ''
      this.backendBuildTime = ''
      try {
        const res = await getAppVersion()
        this.backendAppName = res.name || ''
        this.backendVersion = res.version || ''
        this.backendBuildTime = (res.buildTime && String(res.buildTime).trim()) || ''
      } catch (e) {
        this.backendVersion = ''
      }
    },
    // 显示系统版本信息对话框
    showVersionDialog() {
      this.versionDialogVisible = true
      this.loadBackendVersion()
    },
    showKefuDialog() {
      this.kefuDialogVisible = true
      this.loadKefuPhones()
    },
    parseKefuConfigValue(raw) {
      const lines = String(raw == null ? '' : raw)
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map(s => s.trim())
      return {
        tech: lines[0] || '',
        biz: lines[1] || '',
        qr: lines[2] || ''
      }
    },
    loadKefuPhones() {
      getConfigKey('sys.kefu.info').then(res => {
        const raw = res && (res.msg != null ? res.msg : res.data)
        const parsed = this.parseKefuConfigValue(raw)
        this.kefuTechPhone = parsed.tech || KEFU_DEFAULT_TECH
        this.kefuBizPhone = parsed.biz || KEFU_DEFAULT_BIZ
        this.kefuQrUrl = parsed.qr || ''
      }).catch(() => {
        this.kefuTechPhone = KEFU_DEFAULT_TECH
        this.kefuBizPhone = KEFU_DEFAULT_BIZ
        this.kefuQrUrl = ''
      })
    }
  },
  watch: {
    messageReminderKeys() {
      this.$store.dispatch('app/refreshMessageReminderBadge')
    }
  },
  created() {
    // 获取参数设置第七条参数值
    this.getOrganizationUnit()
    this.$store.dispatch('app/refreshMessageReminderBadge')
  }
}
</script>

<style lang="scss" scoped>
.navbar {
  height: 50px;
  overflow: hidden;
  position: relative;
  background: #fff;
  box-shadow: 0 1px 0 #e8ecf1;
  display: flex;
  align-items: stretch;

  /* 顶部菜单：背景跟主题风格；深色主题反白文字/图标 */
  &.is-top-themed.is-top-dark {
    box-shadow: 0 1px 0 rgba(0, 0, 0, 0.18);

    .navbar-refresh-container {
      color: rgba(255, 255, 255, 0.88);
      &:hover {
        background: rgba(255, 255, 255, 0.12);
        color: #fff;
      }
    }

    .right-menu-item {
      color: rgba(255, 255, 255, 0.88);
      &.hover-effect:hover {
        background: rgba(255, 255, 255, 0.12);
      }
    }

    .organization-wrapper {
      .organization-label,
      .organization-name {
        color: #fff;
      }
    }

    /* 顶栏菜单：用户名/箭头白字（提高优先级，盖过下方默认 #303133） */
    .right-menu .avatar-container .avatar-wrapper .user-nickname,
    .right-menu .avatar-container .avatar-wrapper .el-icon-caret-bottom {
      color: #fff !important;
    }

    ::v-deep .hover-top-item {
      color: rgba(255, 255, 255, 0.88);
    }
    ::v-deep .hover-top-icon {
      color: rgba(255, 255, 255, 0.72);
    }
    ::v-deep .hover-top-item:hover,
    ::v-deep .hover-top-item.is-open,
    ::v-deep .hover-top-item.is-active:hover,
    ::v-deep .hover-top-item.is-active.is-open {
      color: var(--current-color, #2C569A);
      background: #fff;
    }
    ::v-deep .hover-top-item:hover .hover-top-icon,
    ::v-deep .hover-top-item.is-open .hover-top-icon,
    ::v-deep .hover-top-item.is-active:hover .hover-top-icon,
    ::v-deep .hover-top-item.is-active.is-open .hover-top-icon {
      color: var(--current-color, #2C569A);
    }
    ::v-deep .hover-top-item.is-active .hover-top-icon {
      color: #fff;
    }
    ::v-deep .hover-top-item.is-active {
      color: #fff;
      background: rgba(255, 255, 255, 0.16);
    }
    ::v-deep .hover-top-item.is-active::after {
      background: #fff;
    }
    ::v-deep .hover-top-item.is-active:hover::after,
    ::v-deep .hover-top-item.is-active.is-open::after {
      display: none;
    }
  }

  &.is-top-themed.is-top-light.is-top-sky {
    box-shadow: 0 1px 0 rgba(59, 110, 165, 0.18);
  }

  .hamburger-container {
    line-height: 46px;
    height: 100%;
    float: none;
    flex-shrink: 0;
    cursor: pointer;
    transition: background .3s;
    -webkit-tap-highlight-color:transparent;

    &:hover {
      background: rgba(0, 0, 0, .025)
    }
  }

  .navbar-refresh-container {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 100%;
    flex-shrink: 0;
    cursor: pointer;
    color: #5a5e66;
    font-size: 18px;
    transition: background .3s, color .15s;
    -webkit-tap-highlight-color: transparent;

    &:hover {
      background: rgba(0, 0, 0, .025);
      color: #2563eb;
    }
  }

  .breadcrumb-container {
    float: none;
    flex: 1;
    min-width: 0;
  }

  .topmenu-container {
    position: relative;
    left: auto;
    right: auto;
    top: auto;
    flex: 1;
    min-width: 0;
    height: 50px;
  }

  .errLog-container {
    display: inline-block;
    vertical-align: top;
  }

  .right-menu {
    display: flex;
    align-items: center;
    float: none;
    margin-left: auto;
    flex-shrink: 0;
    height: 50px;
    line-height: 1;
    padding-right: 16px;

    &:focus {
      outline: none;
    }

    .right-menu-item {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0 8px;
      height: 50px;
      font-size: 18px;
      color: #5a5e66;
      line-height: 1;
      vertical-align: middle;

      &.hover-effect {
        cursor: pointer;
        transition: background .3s;

        &:hover {
          background: rgba(0, 0, 0, .025)
        }
      }

      &.message-reminder-bell {
        position: relative;

        .el-icon-bell {
          font-size: 18px;
          line-height: 1;
        }

        .message-reminder-bell-badge {
          position: absolute;
          top: 8px;
          right: 2px;
          min-width: 16px;
          height: 16px;
          padding: 0 4px;
          border-radius: 8px;
          background: #f56c6c;
          color: #fff;
          font-size: 11px;
          font-weight: 600;
          line-height: 16px;
          text-align: center;
          box-sizing: border-box;
          pointer-events: none;
          transform: translate(25%, -10%);
        }
      }

      ::v-deep .header-search,
      ::v-deep .svg-icon {
        display: inline-flex;
        align-items: center;
        line-height: 1;
      }
    }

    .avatar-container {
      display: inline-flex !important;
      align-items: center;
      height: 50px;
      margin-right: 0;
      line-height: 1;

      .avatar-wrapper {
        margin-top: 0;
        position: relative;
        display: flex;
        align-items: center;
        height: 50px;
        gap: 6px;
        cursor: pointer;

        .user-nickname {
          max-width: 160px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 14px;
          color: #303133;
          line-height: 1;
          cursor: pointer;
        }

        .el-icon-caret-bottom {
          cursor: pointer;
          position: relative;
          right: auto;
          top: auto;
          font-size: 12px;
          line-height: 1;
        }
      }
    }

    .organization-wrapper {
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
      height: 50px;
      margin-right: 4px;
      padding: 0 8px;
      line-height: 1;

      .organization-label {
        font-weight: bold;
        font-size: 14px;
        color: #303133;
        line-height: 1;
        white-space: nowrap;
      }

      .organization-name {
        font-weight: normal;
        font-size: 14px;
        color: #303133;
        line-height: 1;
        white-space: nowrap;
      }
    }

    .kefu-button {
      margin-right: 0;

      i {
        font-size: 18px;
        line-height: 1;
        display: inline-block;
      }
    }

    .version-button {
      margin-right: 0;

      i {
        font-size: 18px;
        line-height: 1;
        transform: rotate(90deg);
        display: inline-block;
      }
    }
  }
}
</style>

<style lang="scss">
// 系统版本信息对话框样式（不使用scoped，因为el-dialog内容插入到body）
.dialog-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  
  .dialog-close-btn {
    padding: 0;
    font-size: 14px;
    color: #909399;
    
    &:hover {
      color: #303133;
    }
  }
}

.shortcut-guide {
  padding: 8px 0 4px;
  font-size: 14px;
  color: #303133;
  line-height: 1.6;

  .shortcut-guide-lead {
    margin: 0 0 12px;
  }

  .shortcut-guide-steps {
    margin: 0 0 12px;
    padding-left: 22px;

    li {
      margin-bottom: 8px;
    }
  }

  .shortcut-guide-tip {
    margin: 0 0 14px;
    color: #909399;
    font-size: 13px;
  }

  .shortcut-guide-actions {
    text-align: right;
  }
}

.version-info {
  padding: 20px 0;
  
  .version-item {
    display: flex;
    align-items: center;
    margin-bottom: 16px;
    font-size: 14px;
    
    &:last-child {
      margin-bottom: 0;
    }
    
    .version-label {
      width: 100px;
      color: #606266;
      font-weight: 500;
    }
    
    .version-value {
      flex: 1;
      color: #303133;
    }
    
    &.version-about {
      align-items: flex-start;
      
      .version-label {
        margin-top: 2px;
      }
      
      .version-value {
        line-height: 1.6;
        word-wrap: break-word;
        white-space: normal;
      }
    }
  }
}

.kefu-service-dialog {
  border-radius: 8px;
  overflow: hidden;

  .el-dialog__header {
    padding: 12px 16px;
    background: #f2f3f5;
    border-bottom: 1px solid #e8eaed;
  }

  .el-dialog__body {
    padding: 20px 22px 22px;
  }
}

.kefu-panel {
  .kefu-main {
    display: flex;
    align-items: stretch;
    gap: 18px;
  }

  .kefu-phones {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 14px;
    min-width: 0;
  }

  .kefu-phone-card {
    position: relative;
    background: #f3f6fa;
    border-radius: 10px;
    padding: 18px 16px 18px 22px;
    overflow: hidden;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 5px;
      border-radius: 10px 0 0 10px;
    }
  }

  .kefu-phone-tech::before {
    background: #3b82f6;
  }

  .kefu-phone-biz::before {
    background: #22c55e;
  }

  .kefu-phone-label {
    color: #94a3b8;
    font-size: 13px;
    line-height: 1.4;
    margin-bottom: 8px;
  }

  .kefu-phone-num {
    color: #1f2937;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 0.5px;
    line-height: 1.2;
  }

  .kefu-qr-wrap {
    flex: 0 0 200px;
    width: 200px;
    text-align: center;
  }

  .kefu-qr-caption {
    color: #64748b;
    font-size: 14px;
    margin-bottom: 10px;
    line-height: 1.3;
  }

  .kefu-qr-img {
    display: block;
    width: 100%;
    border-radius: 10px;
    border: 1px solid #e5e7eb;
    background: #fff;
  }

  .kefu-cta {
    margin: 22px auto 0;
    width: 78%;
    max-width: 360px;
    height: 44px;
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.5px;
    background: linear-gradient(90deg, #22c55e 0%, #3b82f6 100%);
    box-shadow: 0 6px 16px rgba(59, 130, 246, 0.25);
    user-select: none;
  }
}
</style>
