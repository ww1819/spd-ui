<template>
  <div class="app-container out-warehouse-query-page">

    <el-tabs v-model="activeName" type="card" class="inventory-tabs-compact">
      <el-tab-pane label="库存明细查询" name="first"></el-tab-pane>
      <el-tab-pane label="库存汇总查询" name="second"></el-tab-pane>
      <el-tab-pane label="进销存明细表" name="third"></el-tab-pane>
      <el-tab-pane label="库存预警" name="alert"></el-tab-pane>
      <el-tab-pane label="有效期预警表" name="expiry"></el-tab-pane>
      <el-tab-pane label="库存分布分析表" name="distribution"></el-tab-pane>
      <!-- 运维对账用，暂不对客户开放：历史库存明细 -->
      <!-- <el-tab-pane label="历史库存明细" name="fourth"></el-tab-pane> -->
    </el-tabs>
    <FirstInventory v-if="activeName === 'first'"></FirstInventory>
    <SecondInventory v-if="activeName === 'second'"></SecondInventory>
    <ThirdInventory v-if="activeName === 'third'"></ThirdInventory>
    <InventoryAlert v-if="activeName === 'alert'"></InventoryAlert>
    <ExpiryAlert v-if="activeName === 'expiry'"></ExpiryAlert>
    <InventoryDistribution v-if="activeName === 'distribution'"></InventoryDistribution>
    <!-- <FourthInventory v-if="activeName === 'fourth'"></FourthInventory> -->

  </div>
</template>

<script>
import FirstInventory from "@/views/warehouse/inventory/firstInventory.vue";
import SecondInventory from "@/views/warehouse/inventory/secondInventory.vue";
import ThirdInventory from "@/views/warehouse/inventory/thirdInventory.vue";
import InventoryAlert from "@/views/warehouse/inventory/inventoryAlert.vue";
import ExpiryAlert from "@/views/warehouse/inventory/expiryAlert.vue";
import InventoryDistribution from "@/views/warehouse/inventory/inventoryDistribution.vue";
import FourthInventory from "@/views/warehouse/inventory/fourthInventory.vue";

/** 页内子页签（仅用于切换内容 / 深链 ?tab=；顶部 tags 固定「库存查询」） */
const INVENTORY_TAB_KEYS = {
  first: true,
  second: true,
  third: true,
  alert: true,
  expiry: true,
  distribution: true,
  fourth: true
};
/** 与菜单名称一致，不随子页签改名 */
const INVENTORY_MENU_TITLE = '库存查询';

export default {
  name: "Inventory",
  components: { FirstInventory, SecondInventory, ThirdInventory, InventoryAlert, ExpiryAlert, InventoryDistribution, FourthInventory },
  data() {
    return {
      activeName: 'first',
      /** 避免 replace query 触发 $route 时重复回写 */
      syncingTabFromRoute: false,
      /** 本页路由 path；keep-alive 切走后 $route 已变，禁止用本页标题覆盖其他页签 */
      selfRoutePath: ''
    };
  },
  created() {
    this.selfRoutePath = this.$route.path;
    this.applyInventoryTabFromRoute(this.$route);
  },
  watch: {
    $route(to) {
      // keep-alive 缓存实例在切到其他菜单时仍会收到 $route，不可再改页签标题
      if (!to || to.path !== this.selfRoutePath) return;
      this.applyInventoryTabFromRoute(to);
    },
    activeName(val) {
      if (this.syncingTabFromRoute) return;
      this.syncRouteTabQuery(val);
      this.ensureTopTagMenuTitle();
    }
  },
  methods: {
    isSelfRoute(route) {
      const r = route || this.$route;
      return !!(this.selfRoutePath && r && r.path === this.selfRoutePath);
    },
    /** 支持深链 ?tab=first|second|third|alert|expiry|distribution */
    applyInventoryTabFromRoute(route) {
      if (!this.isSelfRoute(route)) return;
      const q = (route && route.query) || {};
      const tab = q.tab || q.activeTab;
      if (tab && INVENTORY_TAB_KEYS[tab] && tab !== this.activeName) {
        this.syncingTabFromRoute = true;
        this.activeName = tab;
        this.$nextTick(() => {
          this.syncingTabFromRoute = false;
          this.ensureTopTagMenuTitle();
        });
        return;
      }
      this.ensureTopTagMenuTitle();
    },
    /** 仅同步 query.tab，便于刷新后停留在当前子页签；不改顶部页签标题 */
    syncRouteTabQuery(name) {
      if (!this.isSelfRoute()) return;
      const q = { ...(this.$route.query || {}) };
      if (q.tab !== name) {
        q.tab = name;
        this.$router.replace({ path: this.selfRoutePath, query: q }).catch(() => {});
      }
    },
    /** 顶部 tags 固定为菜单名「库存查询」；仅在本页激活时回写本页 path 对应页签 */
    ensureTopTagMenuTitle() {
      if (!this.isSelfRoute()) return;
      const t = INVENTORY_MENU_TITLE;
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
  }
};
</script>

<style>
/* 库存查询页：隐藏右侧滚动条、固定页面不滚动 */
body.inventory-query-fixed {
  overflow-y: hidden !important;
}
body.inventory-query-fixed .main-container {
  overflow-y: hidden !important;
}

/* 仅加粗库存明细表底部横向滚动条 */
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}
body.inventory-query-fixed .out-warehouse-query-page .inv-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
</style>

<style scoped>
/* 库存查询页：顶部/左右/底部留白与出/退库查询完全一致 */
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
/* 子页签与下方搜索区紧贴；标题字号/字重与合同报表查询一致 */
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
/* 子页（明细/汇总等）占满剩余高度 */
.out-warehouse-query-page >>> .app-container.first-inventory-page,
.out-warehouse-query-page >>> .app-container.list-page {
  flex: 1 1 auto !important;
  height: auto !important;
  max-height: none !important;
  min-height: 0 !important;
}
</style>
