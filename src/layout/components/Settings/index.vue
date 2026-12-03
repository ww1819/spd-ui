<template>
  <el-drawer size="280px" :visible="visible" :with-header="false" :append-to-body="true" :show-close="false">
    <div class="drawer-container">
      <div>
        <div class="setting-drawer-content">
          <div class="setting-drawer-title">
            <h3 class="drawer-title">主题风格设置</h3>
          </div>
          <div class="setting-drawer-block-checbox">
            <div
              v-for="item in sideThemeOptions"
              :key="item.value"
              class="setting-drawer-block-checbox-item"
              @click="handleTheme(item.value)"
            >
              <img :src="item.img" :alt="item.label">
              <div class="setting-drawer-block-checbox-label">{{ item.label }}</div>
              <div v-if="sideTheme === item.value" class="setting-drawer-block-checbox-selectIcon" style="display: block;">
                <i aria-label="图标: check" class="anticon anticon-check">
                  <svg viewBox="64 64 896 896" data-icon="check" width="1em" height="1em" :fill="theme" aria-hidden="true" focusable="false" class="">
                    <path d="M912 190h-69.9c-9.8 0-19.1 4.5-25.1 12.2L404.7 724.5 207 474a32 32 0 0 0-25.1-12.2H112c-6.7 0-10.4 7.7-6.3 12.9l273.9 347c12.8 16.2 37.4 16.2 50.3 0l488.4-618.9c4.1-5.1.4-12.8-6.3-12.8z"/>
                  </svg>
                </i>
              </div>
            </div>
          </div>

          <div class="drawer-item">
            <span>主题颜色</span>
            <theme-picker style="float: right;height: 26px;margin: -3px 8px 0 0;" @change="themeChange" />
          </div>
        </div>

        <el-divider/>

        <h3 class="drawer-title">系统布局配置</h3>

        <div class="drawer-item drawer-item--block">
          <span>菜单位置</span>
          <div class="nav-position-options">
            <button
              type="button"
              class="nav-position-card"
              :class="{ 'is-active': navPosition === 'side' }"
              @click="navPosition = 'side'"
            >侧边菜单</button>
            <button
              type="button"
              class="nav-position-card"
              :class="{ 'is-active': navPosition === 'top' }"
              @click="navPosition = 'top'"
            >顶部菜单</button>
          </div>
        </div>

        <div class="drawer-item">
          <span>开启菜单</span>
          <el-switch v-model="sidebarOpened" class="drawer-switch" />
        </div>

        <div class="drawer-item">
          <span>开启顶部菜单</span>
          <el-switch v-model="tagsView" class="drawer-switch" />
        </div>

        <div class="drawer-item">
          <span>固定 Header</span>
          <el-switch v-model="fixedHeader" class="drawer-switch" />
        </div>

        <div class="drawer-item">
          <span>显示 Logo</span>
          <el-switch
            v-model="sidebarLogo"
            class="drawer-switch"
            :disabled="!canEditLogo"
            @change="onSidebarLogoEnabledChange"
          />
        </div>

        <div class="drawer-item drawer-item--block logo-upload-block">
          <span>侧栏 Logo</span>
          <p v-if="!canEditLogo" class="logo-perm-tip">需参数编辑权限；也可由管理员在「参数设置」配置</p>
          <div :class="{ 'is-logo-upload-disabled': !canEditLogo }">
            <image-upload
              v-model="sidebarLogoUrl"
              :limit="1"
              :file-size="2"
              @input="onSidebarLogoUrlChange"
            />
          </div>
        </div>

        <div class="drawer-item">
          <span>动态标题</span>
          <el-switch v-model="dynamicTitle" class="drawer-switch" />
        </div>

        <el-divider/>

        <el-button size="small" type="primary" plain icon="el-icon-document-add" @click="saveSetting">保存配置</el-button>
        <el-button size="small" plain icon="el-icon-refresh" @click="resetSetting">重置配置</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script>
import ThemePicker from '@/components/ThemePicker'
import imgDark from '@/assets/images/dark.svg'
import imgLight from '@/assets/images/light.svg'
import imgMedical from '@/assets/images/medical.svg'
import imgTeal from '@/assets/images/teal.svg'
import imgSky from '@/assets/images/sky.svg'
import imgBrand from '@/assets/images/brand.svg'
import { getConfigKey, updateConfigByKey } from '@/api/system/config'

const LOGO_URL_KEY = 'sys.index.sidebarLogoUrl'
const LOGO_ENABLED_KEY = 'sys.index.sidebarLogoEnabled'

function readConfigMsg(res) {
  if (!res) return ''
  if (res.data != null && String(res.data).trim() !== '' && res.data !== true) {
    return String(res.data).trim()
  }
  if (res.msg != null && res.msg !== '操作成功') {
    return String(res.msg).trim()
  }
  if (res.data != null) {
    return String(res.data).trim()
  }
  return ''
}

export default {
  components: { ThemePicker },
  data() {
    return {
      theme: this.$store.state.settings.theme,
      sideTheme: this.$store.state.settings.sideTheme,
      sidebarLogoUrl: '',
      logoSaving: false,
      sideThemeOptions: [
        { value: 'theme-dark', label: '深色', img: imgDark },
        { value: 'theme-light', label: '浅色', img: imgLight },
        { value: 'theme-medical', label: '医疗蓝', img: imgMedical },
        { value: 'theme-teal', label: '青绿', img: imgTeal },
        { value: 'theme-sky', label: '柔蓝', img: imgSky },
        { value: 'theme-brand', label: '深蓝', img: imgBrand }
      ]
    };
  },
  computed: {
    visible: {
      get() {
        return this.$store.state.settings.showSettings
      }
    },
    canEditLogo() {
      return this.$auth && this.$auth.hasPermi('system:config:edit')
    },
    fixedHeader: {
      get() {
        return this.$store.state.settings.fixedHeader
      },
      set(val) {
        this.$store.dispatch('settings/changeSetting', {
          key: 'fixedHeader',
          value: val
        })
      }
    },
    navPosition: {
      get() {
        return this.$store.state.settings.navPosition
      },
      set(val) {
        this.$store.dispatch('settings/changeSetting', {
          key: 'navPosition',
          value: val
        })
      }
    },
    /** 开启菜单：开=侧栏展开，关=侧栏收拢；默认开 */
    sidebarOpened: {
      get() {
        return !!(this.$store.state.app.sidebar && this.$store.state.app.sidebar.opened)
      },
      set(val) {
        this.$store.dispatch('app/setSideBarOpened', !!val)
      }
    },
    tagsView: {
      get() {
        return this.$store.state.settings.tagsView
      },
      set(val) {
        this.$store.dispatch('settings/changeSetting', {
          key: 'tagsView',
          value: val
        })
      }
    },
    sidebarLogo: {
      get() {
        return this.$store.state.settings.sidebarLogo
      },
      set(val) {
        this.$store.dispatch('settings/changeSetting', {
          key: 'sidebarLogo',
          value: val
        })
      }
    },
    dynamicTitle: {
      get() {
        return this.$store.state.settings.dynamicTitle
      },
      set(val) {
        this.$store.dispatch('settings/changeSetting', {
          key: 'dynamicTitle',
          value: val
        })
      }
    },
  },
  watch: {
    visible(val) {
      if (val) {
        this.loadLogoSettings()
      }
    }
  },
  created() {
    this.loadLogoSettings()
  },
  methods: {
    themeChange(val) {
      this.$store.dispatch('settings/changeSetting', {
        key: 'theme',
        value: val
      })
      this.theme = val;
    },
    handleTheme(val) {
      this.$store.dispatch('settings/changeSetting', {
        key: 'sideTheme',
        value: val
      })
      this.sideTheme = val;
    },
    loadLogoSettings() {
      getConfigKey(LOGO_URL_KEY).then(res => {
        this.sidebarLogoUrl = readConfigMsg(res)
      }).catch(() => {
        this.sidebarLogoUrl = ''
      })
      getConfigKey(LOGO_ENABLED_KEY).then(res => {
        const v = readConfigMsg(res).toLowerCase()
        const enabled = !(v === 'false' || v === '0' || v === 'n' || v === 'no')
        this.$store.dispatch('settings/changeSetting', {
          key: 'sidebarLogo',
          value: enabled
        })
      }).catch(() => {})
    },
    ensureCanEditLogo() {
      if (this.canEditLogo) {
        return true
      }
      this.$modal.msgWarning('需参数编辑权限，或到「参数设置」由管理员配置')
      this.loadLogoSettings()
      this.$root.$emit('sidebar-logo-reload')
      return false
    },
    onSidebarLogoEnabledChange(val) {
      if (!this.ensureCanEditLogo()) {
        return
      }
      this.logoSaving = true
      updateConfigByKey({
        configKey: LOGO_ENABLED_KEY,
        configValue: val ? 'true' : 'false'
      }).then(() => {
        this.$modal.msgSuccess('已更新全局 Logo 显示')
        this.$root.$emit('sidebar-logo-reload')
      }).catch(() => {
        this.loadLogoSettings()
      }).finally(() => {
        this.logoSaving = false
      })
    },
    onSidebarLogoUrlChange(val) {
      if (!this.ensureCanEditLogo()) {
        return
      }
      const next = val == null ? '' : String(val)
      this.logoSaving = true
      updateConfigByKey({
        configKey: LOGO_URL_KEY,
        configValue: next
      }).then(() => {
        this.$modal.msgSuccess(next ? '已更新全局 Logo 图片' : '已清除自定义 Logo')
        this.$root.$emit('sidebar-logo-reload')
      }).catch(() => {
        this.loadLogoSettings()
      }).finally(() => {
        this.logoSaving = false
      })
    },
    saveSetting() {
      this.$modal.loading("正在保存到本地，请稍候...");
      // sidebarLogo 全局配置，不写入本机 layout-setting，避免覆盖服务端
      this.$cache.local.set(
        "layout-setting",
        `{
            "navPosition":"${this.navPosition}",
            "layoutStyleVer":3,
            "sidebarOpened":${this.sidebarOpened},
            "tagsView":${this.tagsView},
            "fixedHeader":${this.fixedHeader},
            "dynamicTitle":${this.dynamicTitle},
            "sideTheme":"${this.sideTheme}",
            "theme":"${this.theme}"
          }`
      );
      setTimeout(this.$modal.closeLoading(), 1000)
    },
    resetSetting() {
      this.$modal.loading("正在清除设置缓存并刷新，请稍候...");
      this.$cache.local.remove("layout-setting")
      setTimeout("window.location.reload()", 1000)
    }
  }
}
</script>

<style lang="scss" scoped>
  .setting-drawer-content {
    .setting-drawer-title {
      margin-bottom: 12px;
      color: rgba(0, 0, 0, .85);
      font-size: 14px;
      line-height: 22px;
      font-weight: bold;
    }

    .setting-drawer-block-checbox {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-start;
      align-items: flex-start;
      margin-top: 10px;
      margin-bottom: 12px;

      .setting-drawer-block-checbox-item {
        position: relative;
        margin-right: 12px;
        margin-bottom: 12px;
        border-radius: 2px;
        cursor: pointer;
        text-align: center;

        img {
          width: 48px;
          height: 48px;
          display: block;
        }

        .setting-drawer-block-checbox-label {
          margin-top: 4px;
          font-size: 12px;
          line-height: 18px;
          color: rgba(0, 0, 0, .65);
        }

        .setting-drawer-block-checbox-selectIcon {
          position: absolute;
          top: 0;
          left: 0;
          width: 48px;
          height: 48px;
          padding-top: 15px;
          padding-left: 24px;
          box-sizing: border-box;
          color: #1890ff;
          font-weight: 700;
          font-size: 14px;
        }
      }
    }
  }

  .drawer-container {
    padding: 20px;
    font-size: 14px;
    line-height: 1.5;
    word-wrap: break-word;

    .drawer-title {
      margin-bottom: 12px;
      color: rgba(0, 0, 0, .85);
      font-size: 14px;
      line-height: 22px;
    }

    .drawer-item {
      color: rgba(0, 0, 0, .65);
      font-size: 14px;
      padding: 12px 0;
    }

    .drawer-switch {
      float: right
    }

    .drawer-item--block {
      display: block;
    }

    .logo-upload-block {
      ::v-deep .component-upload-image {
        margin-top: 8px;
      }

      ::v-deep .el-upload--picture-card,
      ::v-deep .el-upload-list--picture-card .el-upload-list__item {
        width: 80px;
        height: 80px;
        line-height: 80px;
      }

      .is-logo-upload-disabled {
        pointer-events: none;
        opacity: 0.55;
      }
    }

    .logo-perm-tip {
      margin: 6px 0 0;
      font-size: 12px;
      color: #e6a23c;
      line-height: 1.4;
    }

    .nav-position-options {
      display: flex;
      gap: 8px;
      margin-top: 10px;
    }

    .nav-position-card {
      flex: 1;
      height: 36px;
      border: 1px solid #d9d9d9;
      background: #fff;
      border-radius: 6px;
      cursor: pointer;
      color: rgba(0, 0, 0, .65);
      font-size: 13px;
    }

    .nav-position-card.is-active {
      border-color: #2563eb;
      color: #1d4ed8;
      background: #eff6ff;
      font-weight: 600;
    }
  }
</style>
