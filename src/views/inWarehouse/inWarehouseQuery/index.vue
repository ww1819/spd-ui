<template>
  <div class="app-container inWarehouse-query-page">
    <el-tabs v-model="activeName" type="card" class="inWarehouse-query-tabs-compact" @tab-click="handleTabClick">
      <el-tab-pane label="入/退货明细表" name="first"></el-tab-pane>
      <el-tab-pane label="入/退货汇总表" name="second"></el-tab-pane>
      <el-tab-pane label="采购汇总报表" name="purchaseSummary"></el-tab-pane>
    </el-tabs>
    <!-- 首开只挂当前页签；访问过的页签用 v-show 常驻，避免重复创建 -->
    <FirstQuery v-if="visitedTabs.first" v-show="activeName === 'first'" ref="firstQuery"/>
    <SecondQuery v-if="visitedTabs.second" v-show="activeName === 'second'" ref="secondQuery"/>
    <PurchaseSummaryReport v-if="visitedTabs.purchaseSummary" v-show="activeName === 'purchaseSummary'" ref="purchaseSummaryReport" :inline="true" />
  </div>
</template>

<script>
/** 与菜单名称一致，不随页内子页签改名 */
const IN_QUERY_MENU_TITLE = '入/退货查询';

export default {
  name: "InWarehouseQuery",
  components: {
    // 异步分包：首开只画页签壳，明细/汇总随用加载（对齐到货验收瞬开）
    FirstQuery: () => import('@/views/inWarehouse/inWarehouseQuery/firstQuery'),
    SecondQuery: () => import('@/views/inWarehouse/inWarehouseQuery/secondQuery'),
    PurchaseSummaryReport: () => import('@/views/shared/PurchaseSummaryReport')
  },
  data() {
    return {
      activeName: 'first',
      selfRoutePath: '',
      visitedTabs: {
        first: true,
        second: false,
        purchaseSummary: false
      }
    };
  },
  watch: {
    activeName() {
      this.ensureTopTagMenuTitle();
    }
  },
  activated() {
    this.selfRoutePath = this.$route.path;
    document.body.classList.add('inventory-query-fixed');
    this.ensureTopTagMenuTitle();
  },
  deactivated() {
    document.body.classList.remove('inventory-query-fixed');
  },
  mounted() {
    this.selfRoutePath = this.$route.path;
    document.body.classList.add('inventory-query-fixed');
    this.$nextTick(() => this.ensureTopTagMenuTitle());
  },
  beforeDestroy() {
    document.body.classList.remove('inventory-query-fixed');
  },
  methods: {
    isSelfRoute() {
      return !!(this.selfRoutePath && this.$route && this.$route.path === this.selfRoutePath);
    },
    markTabVisited(name) {
      if (name && this.visitedTabs && this.visitedTabs[name] === false) {
        this.$set(this.visitedTabs, name, true);
      }
    },
    /** 顶部 tags 固定为菜单名「入/退货查询」；仅本页激活时回写 */
    ensureTopTagMenuTitle() {
      if (!this.isSelfRoute()) return;
      const t = IN_QUERY_MENU_TITLE;
      const route = this.$route;
      const view = {
        path: this.selfRoutePath,
        fullPath: route.fullPath,
        title: t,
        meta: { ...(route.meta || {}), title: t }
      };
      if (this.$tab && typeof this.$tab.updatePage === 'function') {
        this.$tab.updatePage(view);
      } else {
        this.$store.dispatch('tagsView/updateVisitedView', view);
      }
      this.$store.dispatch('settings/setTitle', t);
    },
    /** 切换到汇总表时再加载数据，避免首屏同时请求明细+汇总 */
    handleTabClick(tab) {
      this.markTabVisited(tab.name);
      this.ensureTopTagMenuTitle();
      // 首次点开时 v-if 刚挂载，需等下一拍再拿 ref
      this.$nextTick(() => {
        if (tab.name === 'first' && this.$refs.firstQuery) {
          if (typeof this.$refs.firstQuery.updateTableHeight === 'function') {
            this.$refs.firstQuery.updateTableHeight();
            setTimeout(() => this.$refs.firstQuery && this.$refs.firstQuery.updateTableHeight(), 80);
          }
        }
        if (tab.name === 'second' && this.$refs.secondQuery) {
          if (typeof this.$refs.secondQuery.getList === 'function') {
            this.$refs.secondQuery.getList();
          }
          if (typeof this.$refs.secondQuery.updateTableHeight === 'function') {
            this.$refs.secondQuery.updateTableHeight();
            setTimeout(() => this.$refs.secondQuery && this.$refs.secondQuery.updateTableHeight(), 80);
          }
        }
        if (tab.name === 'purchaseSummary' && this.$refs.purchaseSummaryReport && typeof this.$refs.purchaseSummaryReport.loadReport === 'function') {
          this.$refs.purchaseSummaryReport.loadReport();
        }
      });
    },
  },
};
</script>

<style>
/* 入/退货查询页：隐藏右侧滚动条、固定页面不滚动（与出/退库共用 inventory-query-fixed） */
body.inventory-query-fixed {
  overflow-y: hidden !important;
}
body.inventory-query-fixed .main-container {
  overflow-y: hidden !important;
}
</style>

<style scoped>
/* 入/退货查询页：顶部收紧、左右 8px；flex 留给子页翻页完整高度 */
.app-container.inWarehouse-query-page {
  display: flex !important;
  flex-direction: column !important;
  padding-top: 4px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
  padding-bottom: 4px !important;
  height: calc(100vh - 92px) !important;
  max-height: calc(100vh - 92px) !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
  min-height: 0 !important;
}
/* 子页签与下方搜索区紧贴；字号/字重与合同报表一致 */
.inWarehouse-query-tabs-compact {
  flex: 0 0 auto;
  margin-top: 0;
  margin-bottom: 0;
}
.inWarehouse-query-tabs-compact >>> .el-tabs__header {
  margin: 0 0 4px !important;
}
.inWarehouse-query-tabs-compact >>> .el-tabs__nav-wrap {
  margin-bottom: 0;
}
.inWarehouse-query-tabs-compact >>> .el-tabs__item {
  font-size: 14px !important;
  font-weight: 700 !important;
}
.inWarehouse-query-tabs-compact >>> .el-tabs__content {
  display: none;
}
/* 子查询页吃掉页签下方剩余高度，避免再套一层 100vh 把翻页裁切 */
.inWarehouse-query-page >>> .app-container.first-inventory-page,
.inWarehouse-query-page >>> .app-container.list-page {
  flex: 1 1 auto !important;
  height: auto !important;
  max-height: none !important;
  min-height: 0 !important;
}
/* 兜底：任何 display:!important 不得盖掉 v-show 隐藏 */
.inWarehouse-query-page >>> .app-container.first-inventory-page[style*="display: none"],
.inWarehouse-query-page >>> .app-container.list-page[style*="display: none"] {
  display: none !important;
}
</style>
