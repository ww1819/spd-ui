<template>
  <div class="app-container out-warehouse-query-page">
    <el-tabs v-model="activeName" type="card" class="inventory-tabs-compact" @tab-click="handleTabClick">
      <el-tab-pane label="出/退库明细表" name="first"></el-tab-pane>
      <el-tab-pane label="出/退库汇总表" name="second"></el-tab-pane>
      <el-tab-pane label="出/退库汇总(供应商)" name="thirdSupplier"></el-tab-pane>
      <el-tab-pane label="出/退库汇总(科室)" name="fourthDepartment"></el-tab-pane>
      <el-tab-pane label="采购汇总报表" name="purchaseSummary"></el-tab-pane>
      <el-tab-pane label="耗材使用排名" name="materialUsageRank"></el-tab-pane>
    </el-tabs>
    <!-- 首开只挂当前页签；访问过的页签用 v-show 常驻，避免重复创建 -->
    <FirstOutQuery v-if="visitedTabs.first" v-show="activeName === 'first'" ref="firstQuery"/>
    <SecondOutQuery v-if="visitedTabs.second" v-show="activeName === 'second'" ref="secondQuery"/>
    <ThirdSupplierOutQuery v-if="visitedTabs.thirdSupplier" v-show="activeName === 'thirdSupplier'" ref="thirdSupplierQuery"/>
    <FourthDepartmentOutQuery v-if="visitedTabs.fourthDepartment" v-show="activeName === 'fourthDepartment'" ref="fourthDepartmentQuery"/>
    <PurchaseSummaryReport v-if="visitedTabs.purchaseSummary" v-show="activeName === 'purchaseSummary'" ref="purchaseSummaryReport" :inline="true" />
    <MaterialUsageRankReport v-if="visitedTabs.materialUsageRank" v-show="activeName === 'materialUsageRank'" ref="materialUsageRankReport" :inline="true" />
  </div>
</template>

<script>
/** 页内子页签（仅切换内容 / 深链 ?tab=；顶部 tags 固定菜单名） */
const OUT_QUERY_TAB_KEYS = {
  first: true,
  second: true,
  thirdSupplier: true,
  fourthDepartment: true,
  purchaseSummary: true,
  materialUsageRank: true
};
const OUT_QUERY_MENU_TITLE = '出/退库查询';

export default {
  name: "OutWarehouseQuery",
  components: {
    // 异步分包：首开只画页签壳，各明细/汇总随用加载（对齐到货验收瞬开）
    FirstOutQuery: () => import('@/views/outWarehouse/outWarehouseQuery/firstOutQuery'),
    SecondOutQuery: () => import('@/views/outWarehouse/outWarehouseQuery/secondOutQuery'),
    ThirdSupplierOutQuery: () => import('@/views/outWarehouse/outWarehouseQuery/thirdSupplierOutQuery'),
    FourthDepartmentOutQuery: () => import('@/views/outWarehouse/outWarehouseQuery/fourthDepartmentOutQuery'),
    PurchaseSummaryReport: () => import('@/views/shared/PurchaseSummaryReport'),
    MaterialUsageRankReport: () => import('@/views/shared/MaterialUsageRankReport')
  },
  data() {
    return {
      activeName: 'first',
      /** 避免 replace query 触发 $route 时重复回写 */
      syncingTabFromRoute: false,
      /** 本页路由 path；keep-alive 切走后禁止用本页标题覆盖其他页签 */
      selfRoutePath: '',
      visitedTabs: {
        first: true,
        second: false,
        thirdSupplier: false,
        fourthDepartment: false,
        purchaseSummary: false,
        materialUsageRank: false
      }
    };
  },
  created() {
    this.selfRoutePath = this.$route.path;
    this.applyOutQueryTabFromRoute(this.$route);
    this.markTabVisited(this.activeName);
  },
  watch: {
    $route(to) {
      if (!to || to.path !== this.selfRoutePath) return;
      this.applyOutQueryTabFromRoute(to);
    },
    activeName(val) {
      this.markTabVisited(val);
      if (this.syncingTabFromRoute) return;
      this.syncRouteTabQuery(val);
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
    this.$nextTick(() => {
      this.syncRouteTabQuery(this.activeName);
      this.ensureTopTagMenuTitle();
    });
  },
  beforeDestroy() {
    document.body.classList.remove('inventory-query-fixed');
  },
  methods: {
    isSelfRoute(route) {
      const r = route || this.$route;
      return !!(this.selfRoutePath && r && r.path === this.selfRoutePath);
    },
    markTabVisited(name) {
      if (name && this.visitedTabs && this.visitedTabs[name] === false) {
        this.$set(this.visitedTabs, name, true);
      }
    },
    /** 支持深链 ?tab=first|second|thirdSupplier|... */
    applyOutQueryTabFromRoute(route) {
      if (!this.isSelfRoute(route)) return;
      const q = (route && route.query) || {};
      const tab = q.tab || q.activeTab;
      if (tab && OUT_QUERY_TAB_KEYS[tab] && tab !== this.activeName) {
        this.syncingTabFromRoute = true;
        this.activeName = tab;
        this.markTabVisited(tab);
        this.$nextTick(() => {
          this.syncingTabFromRoute = false;
          this.ensureTopTagMenuTitle();
        });
        return;
      }
      this.ensureTopTagMenuTitle();
    },
    /** 仅同步 query.tab；不改顶部页签标题 */
    syncRouteTabQuery(name) {
      if (!this.isSelfRoute()) return;
      const q = { ...(this.$route.query || {}) };
      if (q.tab !== name) {
        q.tab = name;
        this.$router.replace({ path: this.selfRoutePath, query: q }).catch(() => {});
      }
    },
    /** 顶部 tags 固定为菜单名「出/退库查询」；仅本页激活时回写 */
    ensureTopTagMenuTitle() {
      if (!this.isSelfRoute()) return;
      const t = OUT_QUERY_MENU_TITLE;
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
      // 首次点开时 v-if 刚挂载，需等下一拍再拿 ref
      this.$nextTick(() => {
        if (tab.name === 'second' && this.$refs.secondQuery) {
          if (typeof this.$refs.secondQuery.getList === 'function') {
            this.$refs.secondQuery.getList();
          }
          if (typeof this.$refs.secondQuery.updateTableHeight === 'function') {
            this.$refs.secondQuery.updateTableHeight();
            setTimeout(() => this.$refs.secondQuery && this.$refs.secondQuery.updateTableHeight(), 80);
          }
        }
        if (tab.name === 'thirdSupplier' && this.$refs.thirdSupplierQuery) {
          if (typeof this.$refs.thirdSupplierQuery.getList === 'function') {
            this.$refs.thirdSupplierQuery.getList();
          }
          if (typeof this.$refs.thirdSupplierQuery.updateTableHeight === 'function') {
            this.$refs.thirdSupplierQuery.updateTableHeight();
            setTimeout(() => this.$refs.thirdSupplierQuery && this.$refs.thirdSupplierQuery.updateTableHeight(), 80);
          }
        }
        if (tab.name === 'fourthDepartment' && this.$refs.fourthDepartmentQuery) {
          if (typeof this.$refs.fourthDepartmentQuery.getList === 'function') {
            this.$refs.fourthDepartmentQuery.getList();
          }
          if (typeof this.$refs.fourthDepartmentQuery.updateTableHeight === 'function') {
            this.$refs.fourthDepartmentQuery.updateTableHeight();
            setTimeout(() => this.$refs.fourthDepartmentQuery && this.$refs.fourthDepartmentQuery.updateTableHeight(), 80);
          }
        }
        if (tab.name === 'purchaseSummary' && this.$refs.purchaseSummaryReport && typeof this.$refs.purchaseSummaryReport.loadReport === 'function') {
          this.$refs.purchaseSummaryReport.loadReport();
        }
        if (tab.name === 'materialUsageRank' && this.$refs.materialUsageRankReport) {
          if (typeof this.$refs.materialUsageRankReport.loadReport === 'function') {
            this.$refs.materialUsageRankReport.loadReport();
          }
          if (typeof this.$refs.materialUsageRankReport.updateTableHeight === 'function') {
            this.$refs.materialUsageRankReport.updateTableHeight();
            setTimeout(() => this.$refs.materialUsageRankReport && this.$refs.materialUsageRankReport.updateTableHeight(), 80);
          }
        }
      });
    },
  },
};
</script>

<style>
/* 出/退库查询页：隐藏右侧滚动条、固定页面不滚动 */
body.inventory-query-fixed {
  overflow-y: hidden !important;
}
body.inventory-query-fixed .main-container {
  overflow-y: hidden !important;
}
</style>

<style scoped>
/* 出/退库查询页：顶部收紧、左右 8px；flex 留给子页翻页完整高度 */
.app-container.out-warehouse-query-page {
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
.inventory-tabs-compact {
  flex: 0 0 auto;
  margin-top: 0;
  margin-bottom: 0;
}
.inventory-tabs-compact >>> .el-tabs__header {
  margin: 0 0 4px !important;
}
.inventory-tabs-compact >>> .el-tabs__nav-wrap {
  margin-bottom: 0;
}
.inventory-tabs-compact >>> .el-tabs__item {
  font-size: 14px !important;
  font-weight: 700 !important;
}
/* 子查询页吃掉页签下方剩余高度，避免再套一层 100vh 把翻页裁切 */
.out-warehouse-query-page >>> .app-container.first-inventory-page,
.out-warehouse-query-page >>> .app-container.list-page {
  flex: 1 1 auto !important;
  height: auto !important;
  max-height: none !important;
  min-height: 0 !important;
}
/* 兜底：任何 display:!important 不得盖掉 v-show 隐藏 */
.out-warehouse-query-page >>> .app-container.first-inventory-page[style*="display: none"],
.out-warehouse-query-page >>> .app-container.list-page[style*="display: none"] {
  display: none !important;
}
</style>

<style>
/* 出/退库查询明细表横向滚动条：与耗材产品维护一致 */
body.inventory-query-fixed .out-warehouse-query-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar,
body.inventory-query-fixed .out-warehouse-query-page .ctk-summary-main-table .el-table__body-wrapper::-webkit-scrollbar,
body.inventory-query-fixed .out-warehouse-query-page .ctk-usage-rank-main-table .el-table__body-wrapper::-webkit-scrollbar,
body.inventory-query-fixed .out-warehouse-query-page .ctk-supplier-summary-main-table .el-table__body-wrapper::-webkit-scrollbar,
body.inventory-query-fixed .out-warehouse-query-page .ctk-department-summary-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
body.inventory-query-fixed .out-warehouse-query-page .ctk-summary-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
body.inventory-query-fixed .out-warehouse-query-page .ctk-usage-rank-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
body.inventory-query-fixed .out-warehouse-query-page .ctk-supplier-summary-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
body.inventory-query-fixed .out-warehouse-query-page .ctk-department-summary-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
body.inventory-query-fixed .out-warehouse-query-page .ctk-summary-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
body.inventory-query-fixed .out-warehouse-query-page .ctk-usage-rank-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
body.inventory-query-fixed .out-warehouse-query-page .ctk-supplier-summary-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
body.inventory-query-fixed .out-warehouse-query-page .ctk-department-summary-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
body.inventory-query-fixed .out-warehouse-query-page .ctk-summary-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
body.inventory-query-fixed .out-warehouse-query-page .ctk-usage-rank-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
body.inventory-query-fixed .out-warehouse-query-page .ctk-supplier-summary-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
body.inventory-query-fixed .out-warehouse-query-page .ctk-department-summary-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  min-width: 2px !important;
  min-height: 4px !important;
  background-clip: padding-box;
  border: 2px solid transparent;
}
body.inventory-query-fixed .out-warehouse-query-page .ctk-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
body.inventory-query-fixed .out-warehouse-query-page .ctk-summary-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
body.inventory-query-fixed .out-warehouse-query-page .ctk-usage-rank-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
body.inventory-query-fixed .out-warehouse-query-page .ctk-supplier-summary-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
body.inventory-query-fixed .out-warehouse-query-page .ctk-department-summary-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}
</style>
