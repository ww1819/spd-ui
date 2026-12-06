<template>
  <div class="app-container out-warehouse-query-page">

    <el-tabs v-model="activeName" type="card" class="inventory-tabs-compact">
      <el-tab-pane label="采购汇总报表（按供应商）" name="supplier"></el-tab-pane>
      <el-tab-pane label="采购明细报表" name="detail"></el-tab-pane>
      <el-tab-pane label="采购汇总报表（按产品）" name="material"></el-tab-pane>
      <el-tab-pane label="产品采购排名" name="rank"></el-tab-pane>
    </el-tabs>
    <PurchaseSummaryBySupplier v-if="activeName === 'supplier'"></PurchaseSummaryBySupplier>
    <PurchaseDetailReport v-if="activeName === 'detail'"></PurchaseDetailReport>
    <PurchaseSummaryByMaterial v-if="activeName === 'material'"></PurchaseSummaryByMaterial>
    <ProductPurchaseRank v-if="activeName === 'rank'"></ProductPurchaseRank>

  </div>
</template>

<script>
import PurchaseSummaryBySupplier from "@/views/datacenter/hospitalInbound/components/PurchaseSummaryBySupplier.vue";
import PurchaseDetailReport from "@/views/datacenter/hospitalInbound/components/PurchaseDetailReport.vue";
import PurchaseSummaryByMaterial from "@/views/datacenter/hospitalInbound/components/PurchaseSummaryByMaterial.vue";
import ProductPurchaseRank from "@/views/datacenter/hospitalInbound/components/ProductPurchaseRank.vue";

export default {
  name: "HospitalInbound",
  components: {
    PurchaseSummaryBySupplier,
    PurchaseDetailReport,
    PurchaseSummaryByMaterial,
    ProductPurchaseRank
  },
  data() {
    return {
      activeName: "supplier"
    };
  },
  activated() {
    document.body.classList.add("inventory-query-fixed");
  },
  deactivated() {
    document.body.classList.remove("inventory-query-fixed");
  },
  mounted() {
    document.body.classList.add("inventory-query-fixed");
  },
  beforeDestroy() {
    document.body.classList.remove("inventory-query-fixed");
  }
};
</script>

<style>
body.inventory-query-fixed {
  overflow-y: hidden !important;
}
body.inventory-query-fixed .main-container {
  overflow-y: hidden !important;
}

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
.out-warehouse-query-page >>> .app-container.first-inventory-page,
.out-warehouse-query-page >>> .app-container.list-page {
  flex: 1 1 auto !important;
  height: auto !important;
  max-height: none !important;
  min-height: 0 !important;
}
</style>
