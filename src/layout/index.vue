<template>
  <div :class="classObj" class="app-wrapper" :style="{'--current-color': theme}">
    <div v-if="device==='mobile'&&sidebar.opened" class="drawer-bg" @click="handleClickOutside"/>
    <sidebar v-if="showSidebar" class="sidebar-container"/>
    <div :class="{hasTagsView:needTagsView,sidebarHide: !showSidebar}" class="main-container">
      <div class="fixed-header">
        <navbar/>
        <tags-view v-if="needTagsView"/>
      </div>
      <app-main/>
      <right-panel>
        <settings/>
      </right-panel>
    </div>
  </div>
</template>

<script>
import RightPanel from '@/components/RightPanel'
import { AppMain, Navbar, Settings, Sidebar, TagsView } from './components'
import ResizeMixin from './mixin/ResizeHandler'
import { mapState } from 'vuex'
import variables from '@/assets/styles/variables.scss'
import { applySideThemeCssVars } from '@/utils/sideTheme'

export default {
  name: 'Layout',
  components: {
    AppMain,
    Navbar,
    RightPanel,
    Settings,
    Sidebar,
    TagsView
  },
  mixins: [ResizeMixin],
  computed: {
    ...mapState({
      theme: state => state.settings.theme,
      sideTheme: state => state.settings.sideTheme,
      navPosition: state => state.settings.navPosition,
      sidebar: state => state.app.sidebar,
      device: state => state.app.device,
      needTagsView: state => state.settings.tagsView
    }),
    showSidebar() {
      return this.navPosition !== 'top' && !this.sidebar.hide
    },
    classObj() {
      return {
        hideSidebar: !this.sidebar.opened,
        openSidebar: this.sidebar.opened,
        withoutAnimation: this.sidebar.withoutAnimation,
        mobile: this.device === 'mobile',
        navTop: this.navPosition === 'top'
      }
    },
    variables() {
      return variables;
    }
  },
  watch: {
    navPosition: {
      immediate: true,
      handler() {
        this.syncNavLayout()
      }
    },
    sideTheme: {
      immediate: true,
      handler(val) {
        applySideThemeCssVars(val)
      }
    }
  },
  methods: {
    syncNavLayout() {
      const isTop = this.navPosition === 'top'
      this.$store.dispatch('app/toggleSideBarHide', isTop)
      if (!isTop) {
        const defaults = this.$store.state.permission.defaultRoutes
        if (defaults && defaults.length) {
          this.$store.commit('SET_SIDEBAR_ROUTERS', defaults)
        }
      }
    },
    handleClickOutside() {
      this.$store.dispatch('app/closeSideBar', { withoutAnimation: false })
    }
  }
}
</script>

<style lang="scss" scoped>
  @import "~@/assets/styles/mixin.scss";
  @import "~@/assets/styles/variables.scss";

  .app-wrapper {
    @include clearfix;
    position: relative;
    height: 100%;
    width: 100%;

    &.mobile.openSidebar {
      position: fixed;
      top: 0;
    }
  }

  .drawer-bg {
    background: #000;
    opacity: 0.3;
    width: 100%;
    top: 0;
    height: 100%;
    position: absolute;
    z-index: 999;
  }

  .fixed-header {
    position: relative;
    flex-shrink: 0;
    z-index: 9;
    width: 100%;
    background: #fff;
    /* 与侧栏顶交界倒角：全局样式见 sidebar.scss */
  }

  /* 顶部菜单时由 navbar 铺主题色，避免白底盖住 */
  .navTop .fixed-header {
    background: transparent;
  }

  .hideSidebar .fixed-header,
  .sidebarHide .fixed-header,
  .navTop .fixed-header,
  .mobile .fixed-header {
    width: 100%;
  }
</style>
