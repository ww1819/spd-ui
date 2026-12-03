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
        v-if="showImage"
        :key="collapse ? 'collapse' : 'expand'"
        class="sidebar-logo-link"
        to="/"
      >
        <img
          :src="collapse ? markLogo : logo"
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

/** 参数键：sys.index.sidebarLogo；0=藏图留白；1=默认图；2=aisipute-wide2 */
const SIDEBAR_LOGO_CONFIG_KEY = 'sys.index.sidebarLogo'

export default {
  name: 'SidebarLogo',
  props: {
    collapse: {
      type: Boolean,
      required: true
    },
    /** false 时保留 84px 槽位但不显示图片（参数值为 0） */
    showImage: {
      type: Boolean,
      default: true
    }
  },
  data() {
    return {
      logoVariant: '1'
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
      // 与侧栏渐变衔接：Logo 区透明，露出父级渐变；浅色主题单独铺白底
      if (this.sideTheme === 'theme-light') {
        return { backgroundColor: this.variables.menuLightBackground, backgroundImage: 'none' }
      }
      return { backgroundColor: 'transparent', backgroundImage: 'none' }
    },
    markLogo() {
      return `${process.env.BASE_URL || '/'}favicon.png`
    },
    logo() {
      return String(this.logoVariant) === '2' ? logoWide2 : logoDefault
    },
    logoAlt() {
      return String(this.logoVariant) === '2' ? '九州通医药集团' : '艾思普特'
    }
  },
  created() {
    this.loadSidebarLogo()
  },
  methods: {
    readConfigValue(res) {
      if (!res) return ''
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
    loadSidebarLogo() {
      getConfigKey(SIDEBAR_LOGO_CONFIG_KEY).then(res => {
        const v = this.readConfigValue(res)
        this.logoVariant = v === '2' ? '2' : '1'
      }).catch(() => {
        this.logoVariant = '1'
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
