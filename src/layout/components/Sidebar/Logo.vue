<template>
  <div
    class="sidebar-logo-container"
    :class="{
      collapse: collapse,
      'is-dark': sideTheme === 'theme-dark',
      'is-medical': sideTheme === 'theme-medical',
      'is-teal': sideTheme === 'theme-teal',
      'is-sky': sideTheme === 'theme-sky',
      'is-navy': sideTheme === 'theme-navy',
      'is-brand': sideTheme === 'theme-brand'
    }"
    :style="logoStyle"
  >
    <transition name="sidebarLogoFade">
      <router-link
        :key="collapse ? 'collapse' : 'expand'"
        class="sidebar-logo-link"
        :class="{ 'logo-hidden': !logoEnabled }"
        to="/"
      >
        <img
          :src="displayLogoSrc"
          class="sidebar-logo"
          :class="{ 'is-mark': collapse }"
          :alt="logoAlt"
        />
      </router-link>
    </transition>
  </div>
</template>

<script>
import logoDefault from '@/assets/logo/aisipute-wide.png'
import logoWide2 from '@/assets/logo/aisipute-wide2.png'
import variables from '@/assets/styles/variables.scss'
import { getConfigKey } from '@/api/system/config'

/** 打包图变体：1=默认 / 2=宽图 */
const SIDEBAR_LOGO_VARIANT_KEY = 'sys.index.sidebarLogo'
/** 自定义上传图相对路径 */
const SIDEBAR_LOGO_URL_KEY = 'sys.index.sidebarLogoUrl'
/** 是否显示图片（关则留占位） */
const SIDEBAR_LOGO_ENABLED_KEY = 'sys.index.sidebarLogoEnabled'

function readConfigMsg(res) {
  if (!res) return ''
  if (res.data != null && String(res.data).trim() !== '' && res.data !== true) {
    return String(res.data).trim()
  }
  // 若依 String 重载时常把值放在 msg
  if (res.msg != null && res.msg !== '操作成功') {
    return String(res.msg).trim()
  }
  if (res.data != null) {
    return String(res.data).trim()
  }
  return ''
}

function parseEnabled(val) {
  const v = String(val == null ? '' : val).trim().toLowerCase()
  if (v === '' || v === 'true' || v === '1' || v === 'y' || v === 'yes') {
    return true
  }
  if (v === 'false' || v === '0' || v === 'n' || v === 'no') {
    return false
  }
  return true
}

export default {
  name: 'SidebarLogo',
  props: {
    collapse: {
      type: Boolean,
      required: true
    }
  },
  data() {
    return {
      logoVariant: '1',
      logoUrl: '',
      logoEnabled: true
    }
  },
  computed: {
    variables() {
      return variables
    },
    sideTheme() {
      return this.$store.state.settings.sideTheme || 'theme-dark'
    },
    logoStyle() {
      if (this.sideTheme === 'theme-light') {
        return { backgroundColor: this.variables.menuLightBackground, backgroundImage: 'none' }
      }
      return { backgroundColor: 'transparent', backgroundImage: 'none' }
    },
    packedLogo() {
      return String(this.logoVariant) === '2' ? logoWide2 : logoDefault
    },
    customLogoSrc() {
      const raw = String(this.logoUrl || '').trim()
      if (!raw) return ''
      if (/^https?:\/\//i.test(raw) || raw.startsWith('data:')) {
        return raw
      }
      const base = process.env.VUE_APP_BASE_API || ''
      if (raw.startsWith(base)) {
        return raw
      }
      return base + (raw.startsWith('/') ? raw : '/' + raw)
    },
    displayLogoSrc() {
      if (this.customLogoSrc) {
        return this.customLogoSrc
      }
      if (this.collapse) {
        return `${process.env.BASE_URL || '/'}favicon.png`
      }
      return this.packedLogo
    },
    logoAlt() {
      if (this.customLogoSrc) {
        return '系统 Logo'
      }
      return String(this.logoVariant) === '2' ? '九州通医药集团' : '艾思普特'
    }
  },
  created() {
    this.loadSidebarLogo()
    this.$root.$on('sidebar-logo-reload', this.loadSidebarLogo)
  },
  beforeDestroy() {
    this.$root.$off('sidebar-logo-reload', this.loadSidebarLogo)
  },
  methods: {
    loadSidebarLogo() {
      Promise.all([
        getConfigKey(SIDEBAR_LOGO_VARIANT_KEY).catch(() => null),
        getConfigKey(SIDEBAR_LOGO_URL_KEY).catch(() => null),
        getConfigKey(SIDEBAR_LOGO_ENABLED_KEY).catch(() => null)
      ]).then(([variantRes, urlRes, enabledRes]) => {
        const variant = readConfigMsg(variantRes)
        this.logoVariant = variant === '2' ? '2' : '1'
        this.logoUrl = readConfigMsg(urlRes)
        this.logoEnabled = parseEnabled(readConfigMsg(enabledRes))
        this.$store.dispatch('settings/changeSetting', {
          key: 'sidebarLogo',
          value: this.logoEnabled
        })
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.sidebarLogoFade-enter-active {
  transition: opacity 1.5s;
}

.sidebarLogoFade-enter,
.sidebarLogoFade-leave-to {
  opacity: 0;
}

.sidebar-logo-container {
  position: relative;
  width: 100%;
  height: 84px;
  line-height: 1;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: none;
  border-bottom: 1px solid #d8dce5;

  &.is-dark,
  &.is-medical,
  &.is-teal,
  &.is-navy,
  &.is-brand {
    border-bottom-color: rgba(255, 255, 255, 0.06);
  }

  &.is-sky {
    border-bottom-color: rgba(59, 110, 165, 0.18);
  }

  & .sidebar-logo-link {
    height: 100%;
    width: 100%;
    display: flex !important;
    align-items: center;
    justify-content: center;
    padding: 8px 12px;
    box-sizing: border-box;
    line-height: 1;

    &.logo-hidden {
      visibility: hidden;
      pointer-events: none;
    }

    & .sidebar-logo {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: center;
      margin: 0;
      border-radius: 0;
    }
  }

  &.collapse {
    .sidebar-logo-link {
      padding: 0 7px;

      .sidebar-logo.is-mark {
        width: 40px;
        height: 40px;
        flex-shrink: 0;
        object-fit: contain;
        object-position: center;
      }
    }
  }
}
</style>
